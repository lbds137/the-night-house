---
id: TASK-15
title: 'Glossary: a link from another page lands its entry under the sticky bar'
status: To Do
assignee: []
created_date: '2026-12-27T21:24:00Z'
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
- [ ] #1 An entry opened by its link from another page starts below the sticky bar, with and without JavaScript, at 375px and 1280px
<!-- AC:END -->
