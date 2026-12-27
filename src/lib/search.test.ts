import { describe, expect, it } from 'vitest';
import { filterCategory, filterMatches, foldForSearch, roleCountMessage } from './search';

describe('foldForSearch', () => {
  it('ignores accents, case and extra whitespace', () => {
    expect(foldForSearch('  Santería\n  and  ÁSATRÚ ')).toBe('santeria and asatru');
  });
});

describe('filterMatches', () => {
  const texts = ['Santería: an Afro-Cuban religion.', 'Egregore: a group entity.'].map(
    foldForSearch,
  );

  it('keeps everything for an empty or blank query', () => {
    expect(filterMatches(texts, '')).toEqual([true, true]);
    expect(filterMatches(texts, '   ')).toEqual([true, true]);
  });

  it('matches without accents or case, anywhere in the entry', () => {
    expect(filterMatches(texts, 'SANTERIA')).toEqual([true, false]);
    expect(filterMatches(texts, 'group')).toEqual([false, true]);
    expect(filterMatches(texts, 'nothing like this')).toEqual([false, false]);
  });
});

describe('filterCategory', () => {
  const name = foldForSearch('Staff Roles');
  const roles = ['Moderator keeps the peace.', 'Médiateur settles disputes.'].map(foldForSearch);

  it('shows only the roles that match', () => {
    expect(filterCategory(name, roles, 1, 'mediateur')).toEqual({
      roles: [false, true],
      notes: false,
      count: 1,
      visible: true,
    });
  });

  it('hides a category with no matching role, whatever notes it has', () => {
    expect(filterCategory(name, roles, 2, 'pronoun')).toEqual({
      roles: [false, false],
      notes: false,
      count: 0,
      visible: false,
    });
  });

  it('shows the whole category, notes included, when its name matches', () => {
    expect(filterCategory(name, roles, 1, 'STAFF')).toEqual({
      roles: [true, true],
      notes: true,
      count: 2,
      visible: true,
    });
  });

  it('keeps a category matched by name that holds only notes', () => {
    expect(filterCategory(name, [], 1, 'staff')).toMatchObject({ count: 0, visible: true });
    expect(filterCategory(name, [], 0, 'staff')).toMatchObject({ count: 0, visible: false });
  });
});

describe('roleCountMessage', () => {
  it('counts in plain words', () => {
    expect([0, 1, 2, 185].map(roleCountMessage)).toEqual([
      'No roles match that filter.',
      '1 role matches.',
      '2 roles match.',
      '185 roles match.',
    ]);
  });
});
