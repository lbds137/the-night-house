import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SITE_TITLE, titleParts } from './site';

describe('titleParts', () => {
  it('splits the site title into its halves and separator', () => {
    expect(titleParts(SITE_TITLE)).toEqual([
      { text: 'The Night House', separator: false, hebrew: false },
      { text: '|', separator: true, hebrew: false },
      { text: 'בית הלילה', separator: false, hebrew: true },
    ]);
  });

  it('splits a Discord server name that uses "·"', () => {
    expect(titleParts('Gay Night House · בית לילה גאה')).toEqual([
      { text: 'Gay Night House', separator: false, hebrew: false },
      { text: '·', separator: true, hebrew: false },
      { text: 'בית לילה גאה', separator: false, hebrew: true },
    ]);
  });

  it('keeps a name without a separator whole', () => {
    expect(titleParts('The Night House')).toEqual([
      { text: 'The Night House', separator: false, hebrew: false },
    ]);
  });

  it('leaves a separator inside a word alone', () => {
    expect(titleParts('A|B')).toEqual([{ text: 'A|B', separator: false, hebrew: false }]);
  });
});

// The weekly invite check covers only DISCORD_INVITE_CODE. An invite written out anywhere else
// (the README once linked the server's vanity URL) could die or change hands unnoticed.
describe('the README', () => {
  const readme = readFileSync(new URL('../../README.md', import.meta.url), 'utf8');

  it("sends people to the site's invite card, not to an invite of its own", () => {
    expect(readme).toContain('(https://thenighthouse.org/#invite)');
    expect(readme).not.toMatch(/discord\.gg|discord(app)?\.com\/invite/i);
  });
});

// The Welcome page's steps once left out that joining is an application staff read by hand.
// The Guide is where that is described, so the steps quote it and can't drift from it.
describe('the join steps on the Welcome page', () => {
  const content = (name: string) =>
    readFileSync(new URL(`../content/${name}.md`, import.meta.url), 'utf8').replace(/\s+/g, ' ');
  const SENTENCE =
    'Discord asks you a few screening questions, and staff read each application by hand.';

  it("describe the application in the Guide's own words, and link to it", () => {
    expect(content('guide')).toContain(SENTENCE);
    expect(content('how-to-join')).toContain(`${SENTENCE} The [Guide](/guide/) lists`);
  });
});
