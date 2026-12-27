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
