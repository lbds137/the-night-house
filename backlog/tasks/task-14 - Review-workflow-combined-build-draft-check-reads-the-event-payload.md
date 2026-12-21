---
id: TASK-14
title: Review workflow - combined-build draft check reads the event payload
status: Done
assignee: []
created_date: '2026-12-20T23:41:00Z'
updated_date: '2026-12-21T14:05:00Z'
labels:
  - workflow
dependencies: []
priority: low
ordinal: 13000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
In `.github/workflows/claude-code-review.yml`, the combined-build job's `if:` reads `github.event.pull_request.draft` from the event payload. That value is fixed when the run starts.

Effect, checked against the job conditions: the automerge job needs `combined-build` to succeed, so a run that started on a draft skips both jobs and nothing merges; marking the PR ready fires `ready_for_review` and starts a new run with a fresh payload. A run that started on a ready PR which is then converted to draft keeps going (`converted_to_draft` is not a trigger) and builds a PR that is now a draft. The automerge job re-reads the live draft state before merging, so nothing merges. The cost is one wasted build; there is no merge bypass.

Fix direction, if it is worth doing: a job-level `if:` cannot call the API, so the live read would be a first step in combined-build that skips the remaining steps on a draft. It needs `pull-requests: read`, set only in that step's `env` (never at job level, never in `$GITHUB_ENV`), because the job runs PR code and the job comment relies on its token staying read-only. Acceptable alternative: leave as is and close the task.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria

<!-- AC:BEGIN -->
- [x] #1 Decide: close as acceptable (one wasted build), or add the live-read step described above.
- [x] #2 If the step is added, a test of its script covers a payload that disagrees with the live state (the harness tests step scripts, not job-level `if:`). (Not applicable: the step is not added.)
<!-- AC:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Closed as acceptable, without a code change (Lila, 2026-12-21, via Deck). Ruled out on merit. The cost is one wasted build in the rare case where a PR is converted to draft mid-run, and automerge re-reads the live draft state, so nothing can merge. The fix would put a `pull-requests: read` token on a step in a job that runs PR code, adding token surface to save that build. This repo's review workflow is its own fork, outside the shared template rollout (deck-platform docs/repo-standard.md), so the shared template has nothing to change either.
<!-- SECTION:FINAL_SUMMARY:END -->
