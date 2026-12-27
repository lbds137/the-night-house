import { Marked } from 'marked';
import { markedSmartypants } from 'marked-smartypants';
import { parse } from 'yaml';
import channelsYaml from '../data/discord-channels.yaml?raw';
import { stripComments } from './comments.ts';
import { parseChannelIds } from './discord';
import { roleById } from './roles';
import { titleParts } from './site';

export { stripComments };

// Smart quotes match what kramdown produced on the Jekyll site. External links open in a new
// tab, which the Jekyll content spelled out per link with kramdown's `{:target="_blank"}`.
const marked = new Marked(markedSmartypants(), {
  gfm: true,
  async: false,
  renderer: {
    link({ href, title, tokens }) {
      const text = this.parser.parseInline(tokens);
      const titleAttr = title ? ` title="${escapeHtml(title)}"` : '';
      const newTab = /^https?:\/\//.test(href) ? ' target="_blank" rel="noopener"' : '';
      return `<a href="${escapeHtml(href)}"${titleAttr}${newTab}>${text}</a>`;
    },
  },
});

// A role mention is a pill: the role's color at ROLE_PILL_ALPHA over the surface the mention
// sits on (.mention-role in global.css), which makes the pill lighter than that surface. The
// name is lightened until it reaches WCAG AA against the pill on each of these surfaces.
// markdown.test.ts reads the same values from global.css, so the two can't drift unnoticed.
export const ROLE_PILL_ALPHA = 0.18;
export const MENTION_SURFACES = {
  panel: '#0c0c0e', // --surface-1: page text, as in the Guide
  card: '#1a1a1e', // --surface-2: a role's card on the Roles page, a command's card
  callout: '#201010', // .callout: --accent at 12% over --surface-1
};
export const MIN_CONTRAST = 4.5;

const escapeHtml = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

type Rgb = [number, number, number];

const parseHex = (hex: string): Rgb => {
  const value = hex.replace(/^#/, '');
  return [0, 2, 4].map((i) => parseInt(value.slice(i, i + 2), 16)) as Rgb;
};

const toHex = (rgb: Rgb) =>
  '#' + rgb.map((c) => Math.round(c).toString(16).padStart(2, '0')).join('');

const luminance = (rgb: Rgb) => {
  const [r, g, b] = rgb.map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const contrast = (a: Rgb, b: Rgb) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

export const contrastRatio = (hexA: string, hexB: string) =>
  contrast(parseHex(hexA), parseHex(hexB));

/** The pill behind a mention of a role colored `roleHex`, on a surface. */
export const rolePillColor = (roleHex: string, surfaceHex: string) => {
  const [role, surface] = [parseHex(roleHex), parseHex(surfaceHex)];
  return toHex(role.map((c, i) => c * ROLE_PILL_ALPHA + surface[i] * (1 - ROLE_PILL_ALPHA)) as Rgb);
};

// Mixing with white keeps the hue. A step is 1/255 of the way there, the finest an 8-bit color
// can show, so the first step that passes is the least lightening that does.
const LIGHTEN_STEPS = 255;

export function legibleRoleColor(hex: string): string {
  const base = parseHex(hex);
  const pills = Object.values(MENTION_SURFACES).map((surface) => rolePillColor(hex, surface));
  // Integer steps, and the check runs on the rounded hex, so rounding can't dip below the bar.
  for (let step = 0; step <= LIGHTEN_STEPS; step++) {
    const candidate = toHex(base.map((c) => c + ((255 - c) * step) / LIGHTEN_STEPS) as Rgb);
    if (pills.every((pill) => contrastRatio(candidate, pill) >= MIN_CONTRAST)) return candidate;
  }
  return '#ffffff';
}

// A bilingual role name ("Rare Archive Access | גישה לארכיון נדיר") may wrap between its halves
// but never inside one, so a long name fits a phone screen. Like the site title, the separator
// isn't read aloud and the Hebrew half is marked as Hebrew.
const mentionName = (name: string) =>
  titleParts(name)
    .map(({ text, separator, hebrew }) =>
      separator
        ? `<span aria-hidden="true">${escapeHtml(text)}</span>`
        : `<span class="mention-part"${hebrew ? ' lang="he" dir="rtl"' : ''}>` +
          `${escapeHtml(text)}</span>`,
    )
    .join(' ');

export function roleMention(id: string): string {
  const role = roleById(id);
  if (role.color === undefined) {
    return `<span class="mention mention-role-default">@${mentionName(role.name)}</span>`;
  }
  return (
    `<span class="mention mention-role" style="--role-color: #${role.color}; ` +
    `--role-text: ${legibleRoleColor(role.color)}">@${mentionName(role.name)}</span>`
  );
}

export const channelPill = (name: string) =>
  `<span class="mention mention-channel">#${escapeHtml(name)}</span>`;

// A pill may only name a channel in discord-channels.yaml; anything else fails the build
// like an unknown role id, so a channel rename or a pill typo can't ship silently.
const channelIds = parseChannelIds(parse(channelsYaml));

export const channelMention = (name: string) => {
  if (!channelIds[name]) {
    throw new Error(`No Discord id for channel "${name}" in discord-channels.yaml`);
  }
  return channelPill(name);
};

// `!c!name!c!` is a channel mention and `!r!<role id>!r!` a role mention (see nodes.yaml).
export function replaceTokens(text: string): string {
  return text
    .replace(/!c!(.+?)!c!/g, (_, name: string) => channelMention(name))
    .replace(/!r!(\d+)!r!/g, (_, id: string) => roleMention(id));
}

// marked has no attribute-list syntax, so kramdown's `{: ...}` would print as literal text.
function prepare(text: string): string {
  const kramdownAttr = text.match(/\{:[^}]*\}/);
  if (kramdownAttr) {
    throw new Error(`Kramdown attribute syntax isn't supported: ${kramdownAttr[0]}`);
  }
  const prepared = replaceTokens(stripComments(text));
  // Any surviving marker is an unclosed or mistyped token that would print raw — valid
  // tokens were consumed above with both markers included, so even a lone `!r!` must fail.
  const leftover = prepared.match(/!c!|!r!/);
  if (leftover) throw new Error(`Unmatched token marker in content: ${leftover[0]}`);
  return prepared;
}

// Hebrew letters, and the spaces, hyphens and apostrophes between them. smartypants writes an
// apostrophe as the numeric entity of the right single quote.
const HEBREW_RUN = /[\u0590-\u05FF]+(?:(?: |-|'|&#8217;)[\u0590-\u05FF]+)*/g;
const VOID_TAG = /^<(?:br|hr|img|input|wbr)\b/i;

/**
 * Marks Hebrew in running text as Hebrew (WCAG 3.1.2), so a screen reader reads it in a Hebrew
 * voice and nobody who edits the text has to remember the tag. Hebrew already inside an
 * element marked lang="he" (a role mention's Hebrew half, hand-written HTML) is left alone,
 * and so are attribute values.
 */
export function tagHebrew(html: string): string {
  const open: boolean[] = []; // per open element: is it marked as Hebrew?
  return html
    .split(/(<[^>]*>)/)
    .map((part) => {
      if (!part.startsWith('<')) {
        if (open.includes(true)) return part;
        return part.replace(HEBREW_RUN, '<span lang="he" dir="rtl">$&</span>');
      }
      if (part.startsWith('</')) open.pop();
      else if (!VOID_TAG.test(part) && !part.endsWith('/>')) open.push(/\slang="he"/.test(part));
      return part;
    })
    .join('');
}

export const renderMarkdown = (text: string) => tagHebrew(marked.parse(prepare(text)) as string);

export const renderInline = (text: string) =>
  tagHebrew(marked.parseInline(prepare(text)) as string);
