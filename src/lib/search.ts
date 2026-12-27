// Shared by the build and the browser: keep this module free of imports so the glossary
// page's client script doesn't pull the Markdown pipeline into its bundle.

export const stripAccents = (text: string) => text.normalize('NFD').replace(/\p{Mn}/gu, '');

/** Accent- and case-insensitive, whitespace-collapsed text for the filter box. */
export const foldForSearch = (text: string) =>
  stripAccents(text).toLowerCase().replace(/\s+/g, ' ').trim();

/** Which entries the filter keeps; an empty query keeps them all. */
export function filterMatches(foldedTexts: string[], query: string): boolean[] {
  const needle = foldForSearch(query);
  return foldedTexts.map((text) => needle === '' || text.includes(needle));
}

/** What the Roles page filter shows of one category, for a query that isn't blank. */
export interface CategoryMatch {
  /** Which of the category's roles stay visible. */
  roles: boolean[];
  /** Whether the category's notes stay visible: only when its name matched. */
  notes: boolean;
  /** How many roles stay visible. */
  count: number;
  /** Whether the category itself stays on the page. */
  visible: boolean;
}

/**
 * A matching category name shows the whole category, notes included, even one that holds
 * only notes. Otherwise the category shows just its matching roles, and goes when none match.
 */
export function filterCategory(
  foldedName: string,
  foldedRoleTexts: string[],
  noteCount: number,
  query: string,
): CategoryMatch {
  const [nameMatches] = filterMatches([foldedName], query);
  const roles = nameMatches
    ? foldedRoleTexts.map(() => true)
    : filterMatches(foldedRoleTexts, query);
  const count = roles.filter(Boolean).length;
  return { roles, notes: nameMatches, count, visible: count > 0 || (nameMatches && noteCount > 0) };
}

/** The line a screen reader hears once the Roles page filter has settled. */
export function roleCountMessage(shown: number): string {
  if (shown === 0) return 'No roles match that filter.';
  return shown === 1 ? '1 role matches.' : `${shown} roles match.`;
}
