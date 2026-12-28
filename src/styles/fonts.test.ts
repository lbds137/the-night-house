// The site serves its own fonts, so no visit is reported to a font host. These checks keep it
// that way, and keep the look: the same files, subsets and weights the pages were designed with.
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import hebrewRanges from '@fontsource-variable/noto-sans-hebrew/unicode.json';
import latinRanges from '@fontsource-variable/noto-sans/unicode.json';
import staticLatinRanges from '@fontsource/noto-sans/unicode.json';
import { GET as fontLicenses } from '../pages/font-licenses.txt';

const read = (path: string) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');
const css = read('src/styles/fonts.css').replace(/\/\*[\s\S]*?\*\//g, '');

interface Face {
  family: string;
  style: string;
  weight: string;
  display: string;
  file: string;
  range: string;
}

const value = (block: string, property: string) =>
  new RegExp(`${property}:\\s*([^;]+);`).exec(block)?.[1].replace(/\s+/g, '').replace(/'/g, '');
const faces: Face[] = [...css.matchAll(/@font-face \{([^}]*)\}/g)].map(([, block]) => ({
  family: /font-family: '([^']+)'/.exec(block)?.[1] ?? '',
  style: value(block, 'font-style') ?? '',
  weight: /font-weight: ([^;]+);/.exec(block)?.[1] ?? '',
  display: value(block, 'font-display') ?? '',
  file: /url\('([^']+)'\)/.exec(block)?.[1] ?? '',
  range: value(block, 'unicode-range') ?? '',
}));
// Each package's own character ranges, by package name.
const packageRanges: Record<string, Record<string, string>> = {
  '@fontsource-variable/noto-sans': latinRanges,
  '@fontsource/noto-sans': staticLatinRanges,
  '@fontsource-variable/noto-sans-hebrew': hebrewRanges,
};
const weights = (family: string, style: string, subset: string) =>
  faces
    .filter(
      (f) =>
        f.family === family &&
        f.style === style &&
        new RegExp(`-${subset}-(wght|400)-`).test(f.file),
    )
    .map((f) => f.weight);

describe('where the fonts come from', () => {
  it('names no Google Fonts host in any page source', () => {
    const sources = Object.keys(import.meta.glob('/src/**/*.{astro,css}', { query: '?raw' }));
    expect(sources).toContain('/src/layouts/Base.astro');
    expect(sources).toContain('/src/styles/fonts.css');
    const hosts = ['googleapis', 'gstatic'].map((name) => `fonts.${name}.com`);
    const naming = sources.filter((path) => hosts.some((host) => read(path).includes(host)));
    expect(naming).toEqual([]);
  });

  it('loads the font faces in the page layout', () => {
    expect(read('src/layouts/Base.astro')).toContain("import '../styles/fonts.css';");
  });

  it("serves every face from a package file, with the package's own character range", () => {
    expect(faces).toHaveLength(8);
    for (const face of faces) {
      const [, pkg, family, subset] =
        /^(@fontsource(?:-variable)?\/(noto-sans(?:-hebrew)?))\/files\/\2-(.+)-(?:wght|400)-/.exec(
          face.file,
        ) ?? [];
      const onDisk = new URL(`../../node_modules/${face.file}`, import.meta.url);
      expect(existsSync(onDisk), face.file).toBe(true);
      const ranges = packageRanges[pkg] ?? {};
      expect(pkg && face.range, face.file).toBe(ranges[subset]);
      expect(face.family).toBe(family === 'noto-sans' ? 'Noto Sans' : 'Noto Sans Hebrew');
      expect(face.display).toBe('swap');
    }
  });

  // The weights the pages were designed with. A weight between two of them falls back to the
  // nearest, as it always did: 500 to 400, bold italic to a slanted 400, Hebrew 800 to 700.
  it('declares for each static file the weight its name gives', () => {
    const fixed = faces.filter((face) => !face.file.includes('-wght-'));
    expect(fixed.length).toBeGreaterThan(0);
    for (const face of fixed) {
      expect(face.weight, face.file).toBe(/-(\d+)-(?:normal|italic)\.woff2$/.exec(face.file)?.[1]);
    }
  });

  it('declares the weights the site has always used', () => {
    for (const subset of ['latin', 'latin-ext']) {
      expect(weights('Noto Sans', 'normal', subset), subset).toEqual(['400', '600 800']);
      expect(weights('Noto Sans', 'italic', subset), subset).toEqual(['400']);
    }
    expect(weights('Noto Sans Hebrew', 'normal', 'hebrew')).toEqual(['400', '600 700']);
  });

  it("uses the families the theme's font stack names", () => {
    const stack = /--font:\s*([^;]+);/.exec(read('src/styles/global.css'))?.[1] ?? '';
    expect(stack.startsWith("'Noto Sans', 'Noto Sans Hebrew', ")).toBe(true);
  });
});

// Google's stylesheet offered every subset and the browser fetched what a page needed. Here
// only three are imported, so text in another script would quietly fall back to a system font.
describe('the text of the site', () => {
  const inRanges = (ranges: string) => {
    const spans = ranges.split(',').map((range) => {
      const [from, to = from] = range.replace('U+', '').split('-');
      return [Number.parseInt(from, 16), Number.parseInt(to, 16)];
    });
    return (codePoint: number) => spans.some(([from, to]) => codePoint >= from && codePoint <= to);
  };
  const imported = inRanges([...new Set(faces.map((face) => face.range))].join(','));
  const others = Object.entries(latinRanges)
    .filter(([subset]) => !['latin', 'latin-ext'].includes(subset))
    .map(([subset, ranges]) => ({ subset, holds: inRanges(ranges) }));
  // A character Noto Sans has in no subset (an emoji, an arrow) never came from these fonts.
  const missing = (text: string) =>
    [...new Set(text)].flatMap((char) => {
      const codePoint = char.codePointAt(0) ?? 0;
      if (imported(codePoint)) return [];
      const subset = others.find((other) => other.holds(codePoint))?.subset;
      return subset ? [`${char} (${subset})`] : [];
    });

  it('tells a character in an imported subset from one that needs another', () => {
    expect(missing('Ásatrú vāmācāra בית →👍')).toEqual([]);
    expect(missing('ἀγάπη Жд')).toEqual([
      'ἀ (greek-ext)',
      'γ (greek)',
      'ά (greek)',
      'π (greek)',
      'η (greek)',
      'Ж (cyrillic)',
      'д (cyrillic)',
    ]);
  });

  it('stays within the subsets fonts.css imports', () => {
    const sources = Object.keys(
      import.meta.glob(['/src/content/*.md', '/src/data/**/*.yaml'], { query: '?raw' }),
    );
    expect(sources).toContain('/src/content/glossary.md');
    expect(sources.some((path) => path.startsWith('/src/data/roles/'))).toBe(true);
    const needed = sources.flatMap((path) => missing(read(path)).map((m) => `${path}: ${m}`));
    expect(needed, 'add these subsets to src/styles/fonts.css').toEqual([]);
  });
});

describe('the font licences', () => {
  it('are published with the site, one for each family', async () => {
    const text = await fontLicenses().text();
    for (const pkg of Object.keys(packageRanges)) {
      const license = read(`node_modules/${pkg}/LICENSE`);
      expect(license).toContain('SIL OPEN FONT LICENSE Version 1.1');
      expect(text).toContain(license.trim());
    }
  });
});
