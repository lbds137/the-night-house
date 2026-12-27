// The site is built with the Node major that package.json asks for. withastro/action picks its
// own default when the workflow names none, and Dependabot bumps that action.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';

const read = (path: string) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');

describe('the deploy workflow', () => {
  const engines: string = JSON.parse(read('package.json')).engines.node;
  const steps: { uses?: string; with?: Record<string, unknown> }[] = parse(
    read('.github/workflows/deploy.yml'),
  ).jobs.build.steps;

  it('names the Node version it builds with, the one package.json asks for', () => {
    const build = steps.find((step) => step.uses?.startsWith('withastro/action@'));
    expect(build).toBeDefined();
    expect(engines).toMatch(/^>=\d+$/);
    expect(String(build?.with?.['node-version'])).toBe(engines.replace('>=', ''));
  });
});
