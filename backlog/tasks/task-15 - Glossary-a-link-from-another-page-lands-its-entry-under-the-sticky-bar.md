---
id: TASK-15
title: 'Glossary: a link from another page lands its entry under the sticky bar'
status: Done
assignee: []
created_date: '2026-12-27T21:24:00Z'
updated_date: '2026-12-28T04:42:00Z'
labels:
  - a11y
  - glossary
dependencies: []
priority: low
type: bug
ordinal: 14000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Opening /glossary/#<entry> from another page (or a fresh tab) scrolls the entry to where the bar's no-JS height estimate puts it. The page script then shows the filter box, the sticky bar grows by about 52px, and the entry's first line sits under it. Measured in Chrome: at 375px the bar ends at 159px and the heading starts at 120px; at 1280px, 97px and 57px. Links within the page are fine, and so is the page without JavaScript.

Older than the A-Z column change; found while measuring it.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 An entry opened by its link from another page starts below the sticky bar, with and without JavaScript, at 375px and 1280px
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Two causes. With scripting, the page script showed the filter box after the browser had already scrolled, so the bar grew over the entry. The filter now keeps its place from the first paint (`@media (scripting: enabled)`), and the CSS estimate counts it.

Without scripting, measuring showed a second case the description did not have: an entry often ended 11 to 36px under the bar after the fonts had arrived (with font requests blocked it landed clear). There the room is now `scroll-padding-top` on the page instead of a margin on each entry, and the bar's own links take it back so that focusing one does not scroll the page. The padding is not used with scripting on: it moved the page when the filter box was focused.

Measured in Chromium at 320, 375, 412 and 1280px, with and without JavaScript, direct and from another page: the entry starts 12 to 15px below the bar in every run.
<!-- SECTION:NOTES:END -->
