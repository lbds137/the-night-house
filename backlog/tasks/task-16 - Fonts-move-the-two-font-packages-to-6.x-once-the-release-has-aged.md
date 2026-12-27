---
id: TASK-16
title: 'Fonts: move the two font packages to 6.x once the release has aged'
status: Deferred
assignee: []
created_date: '2026-12-27T21:24:00Z'
labels:
  - deps
dependencies: []
priority: low
type: chore
ordinal: 15000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
@fontsource-variable/noto-sans and @fontsource/noto-sans are pinned at 5.2.10 and @fontsource-variable/noto-sans-hebrew at 5.2.8. Version 6.0.1 of both was published on 2026-12-27 and 6.0.0 on 2026-12-25, after fifteen months without a release, so the pins are the newest versions older than the three days the Dependabot cooldown waits (.github/dependabot.yml). npm packages have no Dependabot entry here, so nothing will bump them.

Trigger: 2026-12-31 or later. Check that the file names under files/ and the ranges in unicode.json still match src/styles/fonts.css; src/styles/fonts.test.ts fails if they do not.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Both packages are on the newest version at least three days old, and pnpm build passes
<!-- AC:END -->
