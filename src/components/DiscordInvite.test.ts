// The invite card's script asks Discord's API for the live counts, so Discord sees the visit.
// The line under the card says so. It shows only when that request is made: without
// JavaScript the card is a plain link, nothing is asked, and the line stays hidden.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { contrastRatio } from '../lib/markdown';

const component = readFileSync(new URL('./DiscordInvite.astro', import.meta.url), 'utf8');
const css = readFileSync(new URL('../styles/global.css', import.meta.url), 'utf8');
const [markup, script] = component.split('<script>');

const NOTE =
  'This card asks Discord for the live member count, so Discord can see that you visited.';

describe("the invite card's privacy line", () => {
  it('says what the card does, word for word, hidden until the request is made', () => {
    const note = /<p class="invite-note" hidden>\s*([^<]+?)\s*<\/p>/.exec(markup)?.[1];
    expect(note?.replace(/\s+/g, ' ')).toBe(NOTE);
  });

  it('is shown by the script, before the request to Discord goes out', () => {
    const shown = script.indexOf("'.invite-note'");
    const asked = script.indexOf('fetch(');
    expect(shown).toBeGreaterThan(-1);
    expect(asked).toBeGreaterThan(shown);
    expect(script.slice(shown, asked)).toContain("removeAttribute('hidden')");
  });

  it('is readable: muted text at AA on the page panel', () => {
    const rule = /\.invite-note \{([^}]*)\}/.exec(css)?.[1] ?? '';
    expect(rule).toMatch(/color: var\(--text-muted\);/);
    const theme = (name: string) => new RegExp(`--${name}: (#[0-9a-f]{6});`).exec(css)?.[1] ?? '';
    expect(contrastRatio(theme('text-muted'), theme('surface-1'))).toBeGreaterThanOrEqual(4.5);
  });
});
