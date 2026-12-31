// Печатает план запуска в формате ключ=значение для GITHUB_OUTPUT.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createPlan } from './lib/plan.js';

const env = process.env;
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();

/** На master сравнивает с предыдущим пушем, в остальных ветках с точкой ответвления от master. */
function changedFiles() {
  if (env.GITHUB_REF_TYPE === 'tag' || env.GITHUB_EVENT_NAME !== 'push') return null;
  try {
    const base =
      env.GITHUB_REF_NAME === 'master'
        ? env.BEFORE_SHA
        : git('merge-base', 'origin/master', env.GITHUB_SHA);
    return git('diff', '--name-only', base, env.GITHUB_SHA).split('\n').filter(Boolean);
  } catch {
    // Первый пуш или переписанная история: сравнивать не с чем.
    return null;
  }
}

const plan = createPlan({
  refType: env.GITHUB_REF_TYPE,
  refName: env.GITHUB_REF_NAME,
  sha: env.GITHUB_SHA,
  repository: env.GITHUB_REPOSITORY,
  packageVersion: JSON.parse(readFileSync('package.json', 'utf8')).version,
  changed: changedFiles(),
});

for (const [key, value] of Object.entries(plan)) {
  console.log(`${key}=${typeof value === 'string' ? value : JSON.stringify(value)}`);
}
