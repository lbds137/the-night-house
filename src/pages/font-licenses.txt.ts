import hebrewLicense from '@fontsource-variable/noto-sans-hebrew/LICENSE?raw';
import latinLicense from '@fontsource-variable/noto-sans/LICENSE?raw';

// The SIL Open Font License asks that its text travel with the fonts. The site serves the font
// files itself (src/styles/fonts.css), so it serves their licences too, each as its package
// ships it. The italics' package, @fontsource/noto-sans, ships the same Noto Sans text, so it
// has no entry of its own here.
const FONTS = [
  ['Noto Sans', latinLicense],
  ['Noto Sans Hebrew', hebrewLicense],
];

const RULE = '='.repeat(72);
const text = [
  'The fonts this site serves, and their licences.',
  ...FONTS.map(([family, license]) => `${RULE}\n${family}\n${RULE}\n\n${license.trim()}`),
  '',
].join('\n\n');

export const GET = () =>
  new Response(text, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
