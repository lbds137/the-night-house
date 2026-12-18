---
id: TASK-11
title: Adopt cloud test runs (suite off the Deck)
status: Deferred
assignee: []
created_date: '2026-12-06T14:05:00Z'
updated_date: '2026-12-18T16:55:00Z'
labels:
  - deferred
dependencies: []
priority: medium
ordinal: 10000
blocked_on:
  - deck-platform:TASK-938
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Lila 12-06: "machine slowdown affects everyone"; move this repo's test suite to cloud test runs as a fairly high priority. Adoption path (deck-platform docs/cloud-first-tests-design-2026-12-02.md section 5): land .claude/cloud/{setup.sh,step0.md,suite.md} (copy the shape from a repo that has them, e.g. leket or etzah-mcp-server), get one green cloud-test run, then switch this repo's CLAUDE.md/role file so full suites and pre-push gates run through cloud-test (cloud-test record for push-gate). Local keeps single-file inner-loop checks only. Deck adds the repo to the usage meter (DP task). If the whole suite measures under ~1 min and light on CPU, record the numbers; Lila still decides whether it stays local.

Progress 2026-12-17 23:05 UTC: spec landed via PR #139 (merged, all checks green, claude-review PASS). Acceptance cloud run task11-adopt-48ee1311e3-20261217T230316Z in flight on tree 48ee131; on green: stamp recorded, status Done, DP meter task filed.

Progress 2026-12-18 00:2x UTC: runs 1 (48ee1311e3) and 2 (7e0cdb8d95) died the same way — sessions created, no results branch, 22-55 min. The "old unbounded-poll spec" hypothesis below was WRONG.

Root cause 2026-12-18 01:1x UTC (found via Lila reading the VM transcripts): all three runs refused at the prompt's `## Usage gate` step — `git fetch origin usage-meter` fails in the VM CHECKOUT ("no origin remote"), so the session wrote /tmp/report.md on the VM, pushed nothing, and ended per the delivery contract. Never a hang: the sessions obeyed their contract, and the spec (PR #139/#140) was never executed — still unexercised end to end. Deck-side evidence rules out the launcher, the meter and the fleet: cloud-launch's own gate passed pre-launch each time; origin/usage-meter exists and is fresh (4541299); the same night dp-b ×2, tzurot, mazalot ×2 and seyag ×2 all ran green on the same launcher. Repo-specific to this repo's VM checkouts. Filed DP TASK-938 (high) with the evidence and the fix directions; raw `git fetch` stderr from a transcript will name the exact cause. Next: relaunch the acceptance run after DP TASK-938 lands, then the original closure path (green stamp → Done).

Deferred 2026-12-18 (Lila's 0-active ruling via Deck): blocked upstream. Trigger: `upstream deck-platform:TASK-938 done` — a cloud-test run on this repo survives the VM usage gate; then relaunch the acceptance run (label task11-adopt2), poll with `cloud-test status <run> --record`, and on green flip to Done. The spec (`.claude/cloud/*`) is landed but unexercised end to end.
<!-- SECTION:DESCRIPTION:END -->
