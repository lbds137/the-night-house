// Accessibility rules the stylesheet has to keep, checked on the file itself. Read from disk:
// vitest hands a test an empty string for an imported .css file, `?raw` included.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { contrastRatio } from '../lib/markdown';

const css = readFileSync(new URL('./global.css', import.meta.url), 'utf8');

interface Rule {
  selectors: string[];
  body: string;
}

// Innermost blocks only, so a rule inside @media or @container is listed like any other.
const blocks = css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g);
const rules: Rule[] = [...blocks].map(([, selectors, body]) => ({
  selectors: selectors.split(',').map((s) => s.trim()),
  body,
}));

/** Every value the stylesheet gives `property` in a rule for exactly `selector`. */
const values = (selector: string, property: string) => {
  const declaration = new RegExp(`(?:^|;)\\s*${property}:\\s*([^;]+);`, 'g');
  return rules
    .filter((rule) => rule.selectors.includes(selector))
    .flatMap((rule) => [...rule.body.matchAll(declaration)])
    .map((match) => match[1].trim());
};

describe('the stylesheet parser', () => {
  it('finds rules, at the top level and inside @media', () => {
    expect(rules.length).toBeGreaterThan(100);
    expect(values('body', 'margin')).toEqual(['0']);
    expect(values('.site-footer-links a', 'padding')).toEqual(['0.25rem']);
    expect(values(':root', '--glossary-bar-estimate').length).toBeGreaterThan(1);
    expect(values('body', 'no-such-property')).toEqual([]);
  });
});

// WCAG 1.4.1: link blue is 1.94:1 against body text and 1.07:1 against muted text, so a link
// inside a sentence needs a cue that isn't color.
describe('links in running text', () => {
  it.each(['.prose a', '.role-text a', '.role-glossary a', '.callout a', '.site-footer p a'])(
    '%s is underlined',
    (selector) => {
      expect(values(selector, 'text-decoration')).toEqual(['underline']);
    },
  );
});

// WCAG 2.5.8: a target under 24px wide passes only while the centres of neighbouring targets
// are 24px apart. The A–Z bar's columns share its width, so a layout of N columns needs the
// bar to be at least N x 24px wide, whatever the window, its scrollbar or the page padding.
describe('the glossary A–Z bar', () => {
  const TARGET = 24;
  const columns = (rule: string) => Number(/repeat\((\d+),/.exec(rule)?.[1]);
  const containerRule = new RegExp(
    '@container \\(min-width: (\\d+)px\\) \\{\\s*' +
      '\\.glossary-index \\{\\s*(grid-template-columns:[^;]+);',
    'g',
  );
  const byContainer = [...css.matchAll(containerRule)].map(([, width, rule]) => ({
    width: Number(width),
    columns: columns(rule),
  }));

  it("sizes its columns from the bar's own width", () => {
    expect(values('.glossary-tools', 'container-type')).toEqual(['inline-size']);
    // The base rule and one per container query: no @media rule may add columns.
    expect(values('.glossary-index', 'grid-template-columns')).toHaveLength(
      1 + byContainer.length,
    );
  });

  it('gives every column 24px of the bar', () => {
    expect(byContainer.map((layout) => layout.columns)).toEqual([13, 26]);
    for (const { width, columns: count } of byContainer) {
      expect(width / count, `${count} columns from ${width}px`).toBeGreaterThanOrEqual(TARGET);
    }
  });

  it('fits its narrowest layout in a 320px window', () => {
    const [base] = values('.glossary-index', 'grid-template-columns');
    // At 320px the bar is 246px wide: the window less main's padding (2 x 1rem), the panel's
    // border (2 x 1px) and its padding (2 x 1.25rem). Measured in Chrome.
    expect(246 / columns(base)).toBeGreaterThanOrEqual(TARGET);
  });

  it('keeps each letter 24px tall', () => {
    expect(values('.glossary-index a', 'min-height')).toEqual(['1.75rem']);
  });

  // A bar that grows after a link from another page has scrolled covers the entry it opened.
  it('keeps the filter its place, and counts it, until the page script shows it', () => {
    expect(css).toMatch(
      /@media \(scripting: enabled\) \{\s*:root \{\s*--glossary-filter-estimate: 3\.25rem;/,
    );
    expect(values(':root', '--glossary-filter-estimate')).toEqual(['0rem', '3.25rem']);
    expect(values('.glossary-filter[hidden]', 'display')).toEqual(['block']);
    expect(values('.glossary-filter[hidden]', 'visibility')).toEqual(['hidden']);
    const [margin] = values('.glossary-entry', 'scroll-margin-top');
    expect(margin).toContain('var(--glossary-filter-estimate)');
  });

  // Padding on the page holds through the fonts' arrival, where a margin on the entry did not.
  // It moves the page when the filter box is focused, so it is for readers without scripting.
  it('pads the page instead, only without scripting', () => {
    const block = /@media \(scripting: none\) \{([\s\S]*?\n)\}/.exec(css)?.[1] ?? '';
    expect(block).toContain('scroll-padding-top: calc(var(--glossary-bar-estimate) + 0.75rem);');
    expect(css.replace(block, '')).not.toContain('scroll-padding');
    // A margin on top of the padding would leave twice the room, and the bar's own links must
    // take the padding back.
    expect(values('.glossary-entry', 'scroll-margin-top')[1]).toBe('0');
    expect(values('.glossary-tools a', 'scroll-margin-top')).toEqual([
      'calc(-0.75rem - var(--glossary-bar-estimate))',
    ]);
  });
});

// WCAG 1.4.3: text needs 4.5:1 against its background, or 3:1 when it is large: 24px, or
// 18.66px (1.1667rem) and bold. The brand red --accent-strong is 4.31:1 on the page panel, so
// it suits large bold text only; --accent-text is the red for text of ordinary size.
describe('brand red as a text color', () => {
  const theme = (name: string) => values(':root', `--${name}`)[0];
  const SURFACES = ['surface-1', 'surface-2'];
  const textRules = (color: string) =>
    rules.filter((rule) => new RegExp(`(?:^|;)\\s*color:\\s*var\\(--${color}\\)`).test(rule.body));
  const declared = (rule: Rule, property: string) =>
    new RegExp(`(?:^|;)\\s*${property}:\\s*([^;]+);`).exec(rule.body)?.[1].trim();

  it('reads the theme colors', () => {
    expect(theme('accent-strong')).toBe('#d6402f');
    expect(theme('surface-1')).toMatch(/^#[0-9a-f]{6}$/);
  });

  it('gives the rule and join-step numbers --accent-text', () => {
    for (const selector of ['.rules li::marker', '.how-to-join li::marker']) {
      expect(values(selector, 'color'), selector).toEqual(['var(--accent-text)']);
    }
  });

  it('keeps --accent-text at AA on the page panel, where those numbers sit', () => {
    expect(contrastRatio(theme('accent-text'), theme('surface-1'))).toBeGreaterThanOrEqual(4.5);
  });

  it('uses --accent-strong only for large bold text, at 3:1 on panel and card', () => {
    const large = textRules('accent-strong');
    expect(large.length).toBeGreaterThan(0);
    for (const rule of large) {
      const name = rule.selectors.join(', ');
      expect(Number.parseFloat(declared(rule, 'font-size') ?? ''), name).toBeGreaterThanOrEqual(
        1.1667,
      );
      expect(declared(rule, 'font-size'), name).toMatch(/rem$/);
      expect(Number(declared(rule, 'font-weight')), name).toBeGreaterThanOrEqual(700);
    }
    for (const surface of SURFACES) {
      expect(contrastRatio(theme('accent-strong'), theme(surface)), surface).toBeGreaterThan(3);
    }
  });
});

// WCAG 1.4.1: the current page's item differs from the others by its red fill, which is
// 2.81:1 against their gray and looks alike to many color-blind readers. The underline is
// the cue that isn't color, and it survives forced-colors mode, where fills are dropped.
describe('the current page in the navigation', () => {
  it.each(['.nav-item.active', '.nav-menu-item.active'])('%s is underlined', (selector) => {
    expect(values(selector, 'text-decoration')).toEqual(['underline']);
  });
});

// WCAG 2.2.2: nothing on the page moves for more than five seconds unless the reader asked.
describe('the spinning logo', () => {
  it('rests until asked, and never spins with reduced motion', () => {
    // The base rule, then the one inside @media (prefers-reduced-motion: reduce).
    expect(values('.site-logo', 'animation')).toEqual(['spin 6s linear infinite paused', 'none']);
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\) \{\s*\.site-logo \{/);
  });

  it.each([
    '.site-logo:hover',
    '.site-brand:hover .site-logo',
    '.site-brand:focus-visible .site-logo',
  ])('spins for %s', (selector) => {
    expect(values(selector, 'animation-play-state')).toEqual(['running']);
  });
});
