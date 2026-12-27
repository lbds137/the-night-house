// Accessibility rules the stylesheet has to keep, checked on the file itself. Read from disk:
// vitest hands a test an empty string for an imported .css file, `?raw` included.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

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
  const byContainer = [
    ...css.matchAll(
      /@container \(min-width: (\d+)px\) \{\s*\.glossary-index \{\s*(grid-template-columns:[^;]+);/g,
    ),
  ].map(([, width, rule]) => ({ width: Number(width), columns: columns(rule) }));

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
});
