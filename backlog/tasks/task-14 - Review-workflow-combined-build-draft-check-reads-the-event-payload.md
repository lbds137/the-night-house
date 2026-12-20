---
id: TASK-14
title: Review workflow - combined-build draft check reads the event payload
status: To Do
assignee: []
created_date: '2026-12-20T23:41:00Z'
updated_date: '2026-12-20T23:41:00Z'
labels:
  - workflow
dependencies: []
priority: medium
ordinal: 13000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
In `.github/workflows/claude-code-review.yml`, the combined-build job decides whether a PR is a draft from the `pull_request` event payload. A run that started while the PR was a draft carries that stale value, and a run that started on a ready PR keeps saying "ready" after the PR is converted back to draft. A stale run can therefore skip the build and still let the automerge job go ahead on a ready PR.

The automerge job re-reads the draft state live before merging, so a draft is still held at merge time. The gap is only in the combined-build gate.

Fix direction: read the draft state live (as the automerge Merge step does) in the combined-build gate, and add a case to `src/lib/review-workflow.test.ts` for a payload that disagrees with the live state.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria

<!-- AC:BEGIN -->
- [ ] #1 The combined-build gate uses the live draft state, not the event payload.
- [ ] #2 A test covers a payload that disagrees with the live state.
<!-- AC:END -->
