import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  MENTION_SURFACES,
  MIN_CONTRAST,
  ROLE_PILL_ALPHA,
  channelPill,
  contrastRatio,
  legibleRoleColor,
  renderInline,
  renderMarkdown,
} from './markdown';
import { nodes, type RoleNode } from './roles';

const DARK_RED = '604740881471242253'; // color 8b0000
const BLACK = '546393036255526912'; // color 1c1c1c, near-black
const MODERATOR = '499037360340598819'; // no color
const DEAD_CHAT = '857988434454773770'; // name has a straight apostrophe

describe('mention tokens', () => {
  it('renders a channel mention pill', () => {
    expect(renderInline('see !c!polemic-pit!c! first')).toBe(
      'see <span class="mention mention-channel">#polemic-pit</span> first',
    );
  });

  it('escapes HTML in channel names', () => {
    expect(channelPill('<b>')).toContain('#&lt;b&gt;');
  });

  it('fails on a channel name that is not in discord-channels.yaml', () => {
    expect(() => renderInline('!c!nowhere!c!')).toThrow('No Discord id for channel "nowhere"');
  });

  it('fails on a lone channel marker', () => {
    expect(() => renderInline('oops !c! unclosed')).toThrow('Unmatched token marker');
  });

  it('fails on a lone role marker', () => {
    expect(() => renderInline('!r!497610586750976020 unclosed')).toThrow('Unmatched token marker');
  });

  it('refuses a name that collides with Object.prototype', () => {
    expect(() => renderInline('!c!constructor!c!')).toThrow(
      'No Discord id for channel "constructor"',
    );
  });

  it('renders a role mention in the role color', () => {
    const html = renderInline(`!r!${DARK_RED}!r!`);
    expect(html).toContain('class="mention mention-role"');
    expect(html).toContain('--role-color: #8b0000');
    expect(html).toContain('@<span class="mention-part">Dark Red</span></span>');
  });

  it('renders a role with no color as a default mention', () => {
    expect(renderInline(`!r!${MODERATOR}!r!`)).toBe(
      '<span class="mention mention-role-default">@<span class="mention-part">Moderator</span> ' +
        '<span aria-hidden="true">|</span> ' +
        '<span class="mention-part" lang="he" dir="rtl">מתווך</span></span>',
    );
  });

  it('keeps a one-language role name as a single unbreakable part', () => {
    const html = renderInline(`!r!${DARK_RED}!r!`);
    expect(html.match(/class="mention-part"/g)).toHaveLength(1);
    expect(html).not.toContain('aria-hidden');
  });

  it('handles adjacent role and channel tokens', () => {
    const html = renderInline(`!r!${MODERATOR}!r!!c!roles!c!`);
    expect(html).toContain('מתווך</span></span><span class="mention mention-channel">#roles');
  });

  it('applies smart quotes to role names', () => {
    expect(renderInline(`!r!${DEAD_CHAT}!r!`)).toContain(
      'lang="he" dir="rtl">צ&#8217;אט מת</span>',
    );
  });

  it('fails on an unknown role id', () => {
    expect(() => renderInline('!r!123!r!')).toThrow('No role with id 123');
  });
});

// The pill a role mention really sits on, worked out from the stylesheet and not from
// markdown.ts: the role's color at the pill's opacity, over each surface a mention appears on.
// A theme change the lightening doesn't follow fails here. Read from disk: vitest hands a
// test an empty string for an imported .css file, `?raw` included.
const css = readFileSync(new URL('../styles/global.css', import.meta.url), 'utf8');
const channels = (hex: string) =>
  [1, 3, 5].map((i) => parseInt(hex.replace(/^(?!#)/, '#').slice(i, i + 2), 16));
const over = (top: string, under: string, alpha: number) => {
  const [a, b] = [channels(top), channels(under)];
  const mixed = a.map((c, i) => Math.round(c * alpha + b[i] * (1 - alpha)));
  return '#' + mixed.map((c) => c.toString(16).padStart(2, '0')).join('');
};
const themeColor = (name: string) => {
  const match = css.match(new RegExp(`--${name}: (#[0-9a-f]{6});`));
  if (!match) throw new Error(`global.css: no --${name}`);
  return match[1];
};
const mixPercent = (selector: string, color: string, base: string) => {
  const rule = new RegExp(
    `\\n${selector} \\{[^}]*color-mix\\(in srgb, var\\(--${color}\\) (\\d+)%, ${base}\\)`,
  );
  const match = css.match(rule);
  if (!match) throw new Error(`global.css: ${selector} doesn't mix --${color} with ${base}`);
  return Number(match[1]) / 100;
};
const pillAlpha = mixPercent('\\.mention-role', 'role-color', 'transparent');
const surfaces = {
  'the page panel': themeColor('surface-1'),
  'a card': themeColor('surface-2'),
  'a callout': over(
    themeColor('accent'),
    themeColor('surface-1'),
    mixPercent('\\.callout', 'accent', 'var\\(--surface-1\\)'),
  ),
};
const pills = (roleColor: string) =>
  Object.entries(surfaces).map(
    ([where, surface]) => [where, over(roleColor, surface, pillAlpha)] as const,
  );
const hue = (hex: string) => {
  const [r, g, b] = channels(hex);
  const [max, min] = [Math.max(r, g, b), Math.min(r, g, b)];
  if (max === min) return undefined;
  const spread = max - min;
  const sixth =
    max === r ? ((g - b) / spread) % 6 : max === g ? (b - r) / spread + 2 : (r - g) / spread + 4;
  return (sixth * 60 + 360) % 360;
};
const coloredRoles = nodes.filter(
  (node): node is RoleNode & { color: string } => node.type === 'role' && !!node.color,
);

describe('role colors', () => {
  it('reads the pill from the stylesheet', () => {
    expect(pillAlpha).toBe(ROLE_PILL_ALPHA);
    expect(surfaces).toEqual({
      'the page panel': MENTION_SURFACES.panel,
      'a card': MENTION_SURFACES.card,
      'a callout': MENTION_SURFACES.callout,
    });
    expect(over('#ffffff', '#000000', 0.5)).toBe('#808080');
  });

  it('leaves an already legible color alone', () => {
    expect(legibleRoleColor('ffffff')).toBe('#ffffff');
  });

  it('lightens a near-black color to AA contrast', () => {
    const color = legibleRoleColor('1c1c1c');
    expect(color).not.toBe('#1c1c1c');
    for (const [where, pill] of pills('1c1c1c')) {
      expect(contrastRatio(color, pill), where).toBeGreaterThanOrEqual(MIN_CONTRAST);
    }
  });

  // Medium purple is 4.7:1 on the bare card but 3.7:1 on its own, lighter pill.
  it('measures against the pill, not the bare surface', () => {
    expect(contrastRatio('#9370db', surfaces['a card'])).toBeGreaterThanOrEqual(MIN_CONTRAST);
    expect(legibleRoleColor('9370db')).not.toBe('#9370db');
  });

  it('gives every role in nodes.yaml AA contrast against its pill on every surface', () => {
    expect(coloredRoles.length).toBeGreaterThan(150);
    for (const role of coloredRoles) {
      const color = legibleRoleColor(role.color);
      for (const [where, pill] of pills(role.color)) {
        expect(contrastRatio(color, pill), `${role.name} on ${where}`).toBeGreaterThanOrEqual(
          MIN_CONTRAST,
        );
      }
    }
  });

  // Lightening mixes toward white, which keeps the hue; only rounding to 8 bits moves it.
  it("keeps each role's hue and lightens no more than AA needs", () => {
    for (const role of coloredRoles) {
      const color = legibleRoleColor(role.color);
      const [before, after] = [hue(role.color), hue(color)];
      if (before !== undefined && after !== undefined) {
        const drift = Math.abs(before - after);
        expect(Math.min(drift, 360 - drift), `hue of ${role.name}`).toBeLessThan(1.5);
      }
      if (color === `#${role.color.toLowerCase()}`) continue;
      const lowest = Math.min(...pills(role.color).map(([, pill]) => contrastRatio(color, pill)));
      expect(lowest, `${role.name} is lightened past the bar`).toBeLessThan(MIN_CONTRAST + 0.15);
    }
  });

  it('uses the lightened color for the near-black Black role', () => {
    expect(renderInline(`!r!${BLACK}!r!`)).toContain(`--role-text: ${legibleRoleColor('1c1c1c')}`);
  });
});

describe('HTML comments', () => {
  it('removes comments, including multi-line ones', () => {
    expect(renderMarkdown('before\n\n<!--\nHidden\nTerms\n-->\n\nafter')).not.toContain('Hidden');
  });

  it('fails on an unclosed comment', () => {
    expect(() => renderMarkdown('text <!-- never closed')).toThrow('Unclosed HTML comment');
  });

  it('fails when stripping would rebuild an opener', () => {
    expect(() => renderMarkdown('a<!<!---->--b')).toThrow('combine into a new');
  });
});

describe('links and legacy syntax', () => {
  it('opens external links in a new tab', () => {
    expect(renderInline('[Discord](https://discord.com/terms)')).toBe(
      '<a href="https://discord.com/terms" target="_blank" rel="noopener">Discord</a>',
    );
  });

  it('keeps internal links in the same tab', () => {
    expect(renderInline('[Rules](/rules/)')).toBe('<a href="/rules/">Rules</a>');
  });

  it('fails on kramdown attribute syntax', () => {
    expect(() => renderInline('[x](https://example.com){: target="_blank"}')).toThrow(
      "Kramdown attribute syntax isn't supported",
    );
  });
});

// WCAG 3.1.2: a screen reader set to English reads untagged Hebrew letter by letter or skips
// it, so every Hebrew phrase in running text is marked as Hebrew.
describe('Hebrew in running text', () => {
  const HE = '<span lang="he" dir="rtl">';

  // The text without the tagged Hebrew and the tags. A space takes each one's place, so what was
  // around it can't join into something new.
  const untagged = (html: string) =>
    html.replace(/<[^>]*\slang="he"[^>]*>[^<]*<\/[a-z]+>/g, ' ').replace(/<[^>]*>/g, ' ');

  it('marks a Hebrew phrase as one span', () => {
    expect(renderInline('Gay Night House (בית לילה גאה), and')).toBe(
      `Gay Night House (${HE}בית לילה גאה</span>), and`,
    );
  });

  it('marks each phrase of a sentence, and one inside other markup', () => {
    expect(renderInline('the same as מלכות (Malkuth) and **לויתן**')).toBe(
      `the same as ${HE}מלכות</span> (Malkuth) and <strong>${HE}לויתן</span></strong>`,
    );
  });

  it('keeps a word with an apostrophe in one span', () => {
    expect(renderInline("צ'אט מת")).toBe(`${HE}צ&#8217;אט מת</span>`);
  });

  it("leaves a role mention's own Hebrew tag alone, and tags Hebrew after it", () => {
    const html = renderInline(`!r!${DEAD_CHAT}!r! שלום`);
    expect(html).toContain('class="mention-part" lang="he" dir="rtl">צ&#8217;אט מת</span>');
    expect(html.endsWith(`</span> ${HE}שלום</span>`)).toBe(true);
    expect(html.match(/lang="he"/g)).toHaveLength(2);
  });

  it('keeps its place across a line break and an image', () => {
    const tagged = '<span lang="he" dir="rtl">אחת<br>שתיים</span>';
    const html = renderMarkdown(`${tagged} ![שלוש](/x.png) ארבע`);
    expect(html).toContain(tagged);
    expect(html.match(/lang="he"/g)).toHaveLength(2);
    expect(html).toContain('alt="שלוש"');
    expect(html).toContain(`${HE}ארבע</span>`);
  });

  it('leaves no Hebrew untagged on any page written in Markdown', () => {
    const pages = ['commands-intro', 'glossary', 'guide', 'how-to-join', 'roles-intro', 'rules'];
    const hebrew: string[] = [];
    for (const page of [...pages, 'welcome']) {
      const file = new URL(`../content/${page}.md`, import.meta.url);
      const html = renderMarkdown(readFileSync(file, 'utf8'));
      hebrew.push(...(html.match(/[\u0590-\u05FF]+/g) ?? []));
      expect(untagged(html), page).not.toMatch(/[\u0590-\u05FF]/);
    }
    // The Guide's "About the name" holds the phrases this check exists for.
    expect(hebrew).toContain('מלכות');
  });
});
