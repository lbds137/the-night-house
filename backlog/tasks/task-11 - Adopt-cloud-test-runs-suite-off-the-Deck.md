---
id: TASK-11
title: Adopt cloud test runs (suite off the Deck)
status: In Progress
assignee:
  - night-house
created_date: '2026-12-06T14:05:00Z'
updated_date: '2026-12-17T22:45:00Z'
labels: []
dependencies: []
priority: high
ordinal: 10000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Lila 12-06: "machine slowdown affects everyone"; move this repo's test suite to cloud test runs as a fairly high priority. Adoption path (deck-platform docs/cloud-first-tests-design-2026-12-02.md section 5): land .claude/cloud/{setup.sh,step0.md,suite.md} (copy the shape from a repo that has them, e.g. leket or etzah-mcp-server), get one green cloud-test run, then switch this repo's CLAUDE.md/role file so full suites and pre-push gates run through cloud-test (cloud-test record for push-gate). Local keeps single-file inner-loop checks only. Deck adds the repo to the usage meter (DP task). If the whole suite measures under ~1 min and light on CPU, record the numbers; Lila still decides whether it stays local.

Progress 2026-12-17 23:05 UTC: spec landed via PR #139 (merged, all checks green, claude-review PASS). Acceptance cloud run task11-adopt-48ee1311e3-20261217T230316Z in flight on tree 48ee131; on green: stamp recorded, status Done, DP meter task filed.
<!-- SECTION:DESCRIPTION:END -->
