---
id: TASK-12
title: 'Fix dependabot #83-86: css-what 8.1.0 + semver 7.8.6 via pnpm overrides'
status: Done
assignee: []
created_date: '2026-12-17T23:00:00Z'
updated_date: '2026-12-19T23:11:00Z'
labels: []
dependencies: []
priority: medium
ordinal: 11000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
4 medium dependabot alerts, all transitive in pnpm-lock.yaml (Lila 12-14: Dependabot Updates runs fail, so no automated PR — land the override by hand).

- #83-85 css-what@7.0.0 (GHSA-9j36-46c5-8qff, GHSA-2xp8-p559-r942, GHSA-4x64-245j-54h4; fix 8.1.0) — parents: css-select@6.0.0 (astro chain) + svgo@4.1.0
- #86 semver@7.8.5 (GHSA-rfgr-cjwv-66j6 ReDoS; fix 7.8.6) — parents: sharp@0.35.5, typescript-auto-import-cache@0.3.6, volar-service-typescript@0.0.71

Route (Lila 12-14): pnpm.overrides in package.json — "semver": "^7.8.6" (patch, safe) and "css-what": "^8.1.0" (MAJOR bump: verify css-select@6 tolerates it — pnpm build is the proof; if it breaks, bump the parents instead). Then pnpm install (regen lockfile), pnpm build green, push; alerts close on Dependabot's next analysis.

Deferred 2026-12-18 (Lila's 0-active ruling via Deck): the verification is `pnpm build`, which on this repo runs only as the cloud suite (Lila 12-06: no local suite runs) — and the cloud runs are blocked upstream (see deck-platform:TASK-938). Trigger: `upstream deck-platform:TASK-938 done` — a cloud run survives the VM usage gate; then do the override, get the green cloud stamp, push.

Done 2026-12-19 23:11 UTC: PR #142 merged via automerge (`e60f641`, review PASS, all checks green, deploy workflow green). Added `pnpm.overrides` (`css-what: ^8.1.0`, `semver: ^7.8.6`) in `package.json`, regenerated `pnpm-lock.yaml` (`Packages: +2 -2`), runtime smoke-checked `svgo@4.1.0` + `css-select@6.0.0` (CJS + ESM) on Node 24.21.0, and verified via cloud-test run `task12-overrides-4e3f90a6c3-20261219T230319Z` (9s wall time, green, recorded in `green-trees.tsv`). Dependabot open alerts count verified at 0 (`gh api repos/lbds137/the-night-house/dependabot/alerts?state=open`).
<!-- SECTION:DESCRIPTION:END -->
