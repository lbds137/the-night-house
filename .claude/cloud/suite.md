Run this repo's full test suite once on this VM and return the complete output through git. This is a test run, so change nothing in the repo's code: the only files you add are under `@RESULTS@/`.

The suite is the repo's build gate — `package.json`'s `build` = `astro check && vitest run && astro build` — run stage by stage so each stage's verdict lands in the log separately (the repo's CLAUDE.md warns that piping build output hides which stage failed; the file keeps everything). Nothing in it is browser-bound, so it runs as root in the checkout. Step 0 left the checkout with dependencies installed (`pnpm install --frozen-lockfile` ran in setup).

1. After Step 0, in ONE Bash call (timeout 600000 ms), all output to `/tmp/suite.out 2>&1`, the aggregate exit code to `/tmp/suite.rc`:

   ```bash
   bash -c '
     . /tmp/cloud-env.sh
     echo "suite start $(date -Is)"
     rc=0
     echo "== astro check"
     timeout 150 pnpm exec astro check; src=$?
     echo "stage astro-check rc=$src"
     [ "$src" = 0 ] || rc=1
     echo "== vitest"
     timeout 150 pnpm exec vitest run; src=$?
     echo "stage vitest rc=$src"
     [ "$src" = 0 ] || rc=1
     echo "== astro build"
     timeout 240 pnpm exec astro build; src=$?
     echo "stage astro-build rc=$src"
     [ "$src" = 0 ] || rc=1
     echo "gate rc=$rc"
     echo "suite end $(date -Is)"
     exit $rc
   ' > /tmp/suite.out 2>&1
   echo rc=$? > /tmp/suite.rc
   ```

   A stage failed iff its `stage <name> rc=` line is not `rc=0` (a failed stage does not stop the chain, so all three always run); `gate rc=` is the aggregate the rc file carries. If the Bash call itself times out, first run `pgrep -a -f '[a]stro check|[v]itest|[a]stro build'` — the bracket form is required: a plain pattern would match your own wrapper shell's command line (it carries the pattern text; pgrep -f matches it and pgrep does not exclude its parent, so an unfiltered pgrep always reports "alive"). Branch on what that pgrep shows:

   - A real stage process is alive: do not start another. Poll `/tmp/suite.rc` at most 5 times, 2 minutes apart, then run the pgrep once more. If `/tmp/suite.rc` has appeared, go to step 2. If a stage is STILL alive, take the stall verdict below — do not rerun over a live stage and do not keep polling. If nothing is running and `/tmp/suite.rc` is still absent, remove `/tmp/suite.out` and `/tmp/suite.rc` and rerun in the background (command below).
   - Nothing is running and `/tmp/suite.rc` is absent: the call died before its rc capture — go straight to the background rerun, no polls first.

   The background rerun runs with the rc capture INSIDE the quoted `bash -c` (an `echo rc=$?` outside it would record the rc of `&`, always 0):

   `nohup bash -c '. /tmp/cloud-env.sh; echo "suite start $(date -Is)"; rc=0; echo "== astro check"; timeout 150 pnpm exec astro check; src=$?; echo "stage astro-check rc=$src"; [ "$src" = 0 ] || rc=1; echo "== vitest"; timeout 150 pnpm exec vitest run; src=$?; echo "stage vitest rc=$src"; [ "$src" = 0 ] || rc=1; echo "== astro build"; timeout 240 pnpm exec astro build; src=$?; echo "stage astro-build rc=$src"; [ "$src" = 0 ] || rc=1; echo "gate rc=$rc"; echo "suite end $(date -Is)"; echo rc=$rc > /tmp/suite.rc' >/tmp/suite.out 2>&1 &`

   then poll `/tmp/suite.rc` at most 8 times, 2 minutes apart — the stages' timeouts sum to 540 s plus startup, so 5 polls can end before a healthy slow run does. If the rc still has not appeared after those polls, take the stall verdict.

   Stall verdict (reached from either branch above): stop polling and deliver the run's outcome instead of waiting. Run step 4's copy command (its MISSING lines cover the steps that never ran), then add a `stopped.txt` naming the stall — `no suite rc after <N> minutes since the background rerun launched` (or `... since the first suite Bash call`, when no rerun started), plus the last pgrep line — commit and push it as in step 5, and report the stall as the run's verdict.

2. The report needs the two `suite start` / `suite end` lines (the wall time), each stage's rc line, vitest's summary line (`Test Files  X passed` / `Tests  X passed`), and — for each failed stage — the last 10 lines of its section of `/tmp/suite.out`. Not the whole log.
3. Full log of the failing stage alone: for each stage whose rc line is not `rc=0`, run that stage by itself in one Bash call, `mkdir -p /tmp/probes` done once, one at a time, e.g. for astro check: `. /tmp/cloud-env.sh && timeout 600 pnpm exec astro check > /tmp/probes/astro-check.out 2>&1; echo "rc=$?" >> /tmp/probes/astro-check.out` (vitest: `pnpm exec vitest run`; build: `pnpm exec astro build`, each with its own `/tmp/probes/<name>.out`). With no failed stage, skip this step.
4. In ONE Bash call, copy the results: `mkdir -p @RESULTS@ && git rev-parse HEAD > @RESULTS@/head.txt && for f in cloud-setup.out suite.out suite.rc; do if [ -f "/tmp/$f" ]; then cp "/tmp/$f" @RESULTS@/; else echo "MISSING: /tmp/$f (that step never ran)" | tee -a @RESULTS@/missing.txt; fi; done; if [ -d /tmp/probes ]; then cp -r /tmp/probes @RESULTS@/; fi; { nproc; free -g; uname -a; node --version; pnpm --version; } > @RESULTS@/host.txt`. `head.txt` was written before any commit: it is the tree the suite ran on. A MISSING line means that step never ran; say so in the report.
5. `git add @RESULTS@ && git commit -m "cloud-test: suite output"`, then push the branch. The push target is the `cloud-test/*` scratch branch you were started on (never `main`; this repo's ruleset refuses direct pushes to `main` outside `backlog/`). Commit identity and push authentication are the claude CLI's own on this VM — the dispatcher's prompt carries the Delivery section with the same rules (commit on the started branch, push to origin, open no PR). The pushed files are the deliverable: the driver reads them from git, not from your report.
6. In the report, give: rc (from `/tmp/suite.rc`); the `suite start` and `suite end` lines; every stage's rc line; vitest's summary line; the last 10 lines of each failed stage's section; every MISSING (setup or step 4), `install FAILED`, `node install FAILED`, `pnpm install FAILED`, `packageManager FAILED`, `VERSION PROBLEM` or `smoke FAILED` line verbatim. Do not analyse the failures.
