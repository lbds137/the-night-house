---
id: TASK-17
title: 'Fonts: the glossary''s first visit loads a 185 KB italic file for two letters'
status: Done
assignee: []
created_date: '2026-12-27T21:24:00Z'
updated_date: '2026-12-28T04:42:00Z'
labels:
  - performance
  - fonts
dependencies: []
priority: medium
type: enhancement
ordinal: 16000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The glossary sets three words in italics with a macron (the letters ā and ī), which need the Latin Extended italic file. As a variable font from @fontsource-variable/noto-sans that file is 185 KB; the static 400-weight italic that Google served was 56 KB. The Latin italic file is 39 KB against 14 KB for the same reason, on every page with italics.

First visit, fonts only, measured in Chrome at 375px with the cache off: Glossary 118 KB with Google's fonts, 271 KB self-hosted; Rules 62 KB, now 86 KB; every other page 48 KB, now 47 KB.

Smallest fix: take the two italic faces from the static package @fontsource/noto-sans (noto-sans-latin-400-italic.woff2, 14 KB, and noto-sans-latin-ext-400-italic.woff2, 57 KB), which brings Glossary back to about 119 KB and Rules to about 61 KB. That is a third dependency, so it waits for the owner's yes.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The glossary's first visit loads no more font bytes than it did from Google (about 118 KB)
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Measured on the live site on 2026-12-27: first visit, fonts only, Glossary 119,196 bytes and Rules 61,972. The owner approved the third package, @fontsource/noto-sans, the same day.
<!-- SECTION:NOTES:END -->
