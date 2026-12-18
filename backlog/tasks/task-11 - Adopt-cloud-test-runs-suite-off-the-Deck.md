---
id: TASK-11
title: Adopt cloud test runs (suite off the Deck)
status: To Do
assignee: []
created_date: '2026-12-06T14:05:00Z'
updated_date: '2026-12-18T00:26:00Z'
labels: []
dependencies: []
priority: high
ordinal: 10000
blocked_on:
  - event:"cloud run task11-adopt-aabd11d8c4 (fixed spec) verdict — green = record stamp + Done; hang without verdict = inspect the 2 hung claude.ai sessions (48ee131 18:03, 7e0cdb8 18:55)"
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Lila 12-06: "machine slowdown affects everyone"; move this repo's test suite to cloud test runs as a fairly high priority. Adoption path (deck-platform docs/cloud-first-tests-design-2026-12-02.md section 5): land .claude/cloud/{setup.sh,step0.md,suite.md} (copy the shape from a repo that has them, e.g. leket or etzah-mcp-server), get one green cloud-test run, then switch this repo's CLAUDE.md/role file so full suites and pre-push gates run through cloud-test (cloud-test record for push-gate). Local keeps single-file inner-loop checks only. Deck adds the repo to the usage meter (DP task). If the whole suite measures under ~1 min and light on CPU, record the numbers; Lila still decides whether it stays local.

Progress 2026-12-17 23:05 UTC: spec landed via PR #139 (merged, all checks green, claude-review PASS). Acceptance cloud run task11-adopt-48ee1311e3-20261217T230316Z in flight on tree 48ee131; on green: stamp recorded, status Done, DP meter task filed.

Progress 2026-12-18 00:2x UTC: runs 1 (48ee1311e3) and 2 (7e0cdb8d95, launched 4 min BEFORE the spec fix merged) both HUNG — sessions created, base refs pushed, no run branch ever, 22-55 min, while a seyag haiku run went final in between (model exonerated; repo tracked settings carry no hooks). Both ran the OLD unbounded-poll spec. Run 3 `task11-adopt-aabd11d8c4-20261218T002128Z` is live on the FIXED spec (aabd11d, PR #140): green → stamp; or its new stall path delivers stopped.txt with the VM-side evidence. If run 3 also hangs with no verdict, the failure is before the suite (setup or first turn) — escalate to Lila to inspect the claude.ai sessions.
<!-- SECTION:DESCRIPTION:END -->
