// Runs the weekly invite check's real step the way Actions does (bash -e) against stub curl,
// gh and sleep. The check runs once a week and nobody watches it pass, so this is what shows
// that it fails when it should.
import { spawnSync } from 'node:child_process';
import {
  chmodSync,
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { DISCORD_INVITE_CODE, DISCORD_SERVER_ID } from './site';

const workflow = parse(
  readFileSync(new URL('../../.github/workflows/invite-check.yml', import.meta.url), 'utf8'),
);
const script: string = workflow.jobs.check.steps.find(
  (step: { name?: string }) => step.name === 'Check the invite',
).run;

// The step reads src/lib/site.ts from the checkout and writes invite.json beside it.
const dir = mkdtempSync(join(tmpdir(), 'invite-workflow-'));
afterAll(() => rmSync(dir, { recursive: true, force: true }));
mkdirSync(join(dir, 'bin'));
mkdirSync(join(dir, 'src', 'lib'), { recursive: true });
copyFileSync(new URL('./site.ts', import.meta.url), join(dir, 'src', 'lib', 'site.ts'));

// STATUSES holds one HTTP status per try ("000" is a network failure, as curl reports it).
const STUBS = {
  curl: `#!/bin/bash
out=; url=
while [ $# -gt 0 ]; do
  case "$1" in
    -o) out=$2; shift ;;
    http*) url=$1 ;;
  esac
  shift
done
echo "curl $url" >>"$CALLS"
n=$(grep -c '^curl ' "$CALLS")
status=$(echo "$STATUSES" | cut -d, -f"$n")
[ -n "$status" ] || { echo "stub curl: no status for try $n" >&2; exit 9; }
[ "$status" = 200 ] && printf '%s' "$BODY" >"$out"
[ "$status" = 404 ] && printf '%s' '{"message": "Unknown Invite", "code": 10006}' >"$out"
printf '%s' "$status"
[ "$status" = 000 ] && exit 28
exit 0
`,
  gh: `#!/bin/bash
case "$1 $2" in
  "issue list") echo "\${OPEN_ISSUES:-0}" ;;
  "issue create") echo "gh $*" >>"$CALLS" ;;
  *) echo "stub gh: unexpected $*" >&2; exit 9 ;;
esac
`,
  sleep: `#!/bin/bash
echo "sleep $*" >>"$CALLS"
`,
};
for (const [name, body] of Object.entries(STUBS)) {
  writeFileSync(join(dir, 'bin', name), body);
  chmodSync(join(dir, 'bin', name), 0o755);
}
writeFileSync(join(dir, 'step.sh'), script);

const invite = (overrides: object = {}) =>
  JSON.stringify({
    code: DISCORD_INVITE_CODE,
    expires_at: null,
    guild: { id: DISCORD_SERVER_ID, name: 'The Night House' },
    approximate_member_count: 94,
    ...overrides,
  });

const check = (statuses: string, body = invite(), env: Record<string, string> = {}) => {
  const calls = join(dir, 'calls.log');
  writeFileSync(calls, '');
  const result = spawnSync('bash', ['-e', join(dir, 'step.sh')], {
    cwd: dir,
    encoding: 'utf8',
    env: {
      ...process.env,
      PATH: `${join(dir, 'bin')}${delimiter}${process.env.PATH}`,
      CALLS: calls,
      STATUSES: statuses,
      BODY: body,
      REPO: 'o/r',
      ...env,
    },
  });
  const log = readFileSync(calls, 'utf8').trim().split('\n');
  return {
    passed: result.status === 0,
    output: `${result.stdout}${result.stderr}`,
    tries: log.filter((line) => line.startsWith('curl ')),
    waits: log.filter((line) => line.startsWith('sleep ')),
    issues: log.filter((line) => line.startsWith('gh issue create')),
  };
};

describe('Check the invite', () => {
  it("passes on the site's own invite when it never expires", () => {
    const { passed, tries, output } = check('200');
    expect(output).toContain('HTTP 200');
    expect(passed).toBe(true);
    expect(tries).toEqual([
      `curl https://discord.com/api/v10/invites/${DISCORD_INVITE_CODE}?with_counts=true`,
    ]);
  });

  it('tries again after a rate limit or a network failure', () => {
    const { passed, tries, waits } = check('429,000,200');
    expect(passed).toBe(true);
    expect(tries).toHaveLength(3);
    expect(waits).toHaveLength(2);
  });

  it.each(['429,429,429', '000,000,000', '500,403,429'])(
    'fails when Discord never answers the question (%s)',
    (statuses) => {
      const { passed, tries, output, issues } = check(statuses);
      expect(tries).toHaveLength(3);
      expect(output).toContain("wasn't checked");
      expect(passed).toBe(false);
      // No answer is not evidence that the invite is dead.
      expect(issues).toEqual([]);
    },
  );

  it("fails when the invite leads to another server's id", () => {
    const body = invite({ guild: { id: '111111111111111111', name: 'Elsewhere' } });
    const { passed, output } = check('200', body);
    expect(output).toContain('leads to server 111111111111111111');
    expect(passed).toBe(false);
  });

  it('fails when the invite has an expiry date', () => {
    const { passed, output } = check('200', invite({ expires_at: '2027-01-03T00:00:00+00:00' }));
    expect(output).toContain('expires on 2027-01-03T00:00:00+00:00');
    expect(passed).toBe(false);
  });

  it("fails when a 200 answer isn't an invite", () => {
    for (const body of ['<html>Just a moment...</html>', '{}', '{"guild": null}']) {
      const { passed, output } = check('200', body);
      expect(output, body).toContain('names no server');
      expect(passed, body).toBe(false);
    }
  });

  it('opens an issue and fails when the invite is gone, also after a retry', () => {
    for (const statuses of ['404', '503,404']) {
      const { passed, output, issues } = check(statuses);
      expect(output).toContain('is dead (HTTP 404)');
      expect(passed).toBe(false);
      expect(issues).toHaveLength(1);
      expect(issues[0]).toContain(`Discord invite ${DISCORD_INVITE_CODE} no longer works`);
    }
  });

  it("doesn't open a second issue for the same dead invite", () => {
    const { passed, issues } = check('404', invite(), { OPEN_ISSUES: '1' });
    expect(passed).toBe(false);
    expect(issues).toEqual([]);
  });
});
