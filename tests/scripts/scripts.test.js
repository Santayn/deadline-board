import { describe, expect, it } from 'vitest';
import { buildMessage, escapeV2, summarize } from '../../scripts/lib/notify.js';
import { contoursFor, createPlan, versionFor } from '../../scripts/lib/plan.js';
import { parseCommit, renderNotes } from '../../scripts/lib/release-notes.js';

describe('план запуска', () => {
  const base = {
    refType: 'branch',
    refName: 'master',
    sha: 'abcdef1234',
    packageVersion: '0.1.0',
    repository: 'User/Deadline-Board',
  };

  it.each([
    ['branch', 'feature/x', ['dev']],
    ['branch', 'hotfix/x', ['dev']],
    ['branch', 'release/1.0', ['test']],
    ['branch', 'master', ['test']],
    ['branch', 'docs/x', []],
    ['tag', 'v1.2.3', ['prod']],
    ['tag', 'v1.2.3-beta', []],
  ])('%s %s разворачивается на %j', (refType, refName, expected) => {
    expect(contoursFor({ refType, refName })).toEqual(expected);
  });

  it('берёт версию из тега, а без него из package.json и коммита', () => {
    expect(versionFor({ ...base, refType: 'tag', refName: 'v1.2.3' })).toBe('1.2.3');
    expect(versionFor(base)).toBe('0.1.0-abcdef12');
  });

  it('запускает только то, что затронуто изменениями', () => {
    expect(createPlan({ ...base, changed: ['website/docs/api.md'] })).toMatchObject({
      app: false,
      tests: false,
      contours: [],
    });
    expect(createPlan({ ...base, changed: ['tests/app.test.ts'] })).toMatchObject({
      app: false,
      tests: true,
    });
    expect(createPlan({ ...base, changed: ['src/app.ts'] })).toEqual({
      app: true,
      tests: true,
      contours: ['test'],
      version: '0.1.0-abcdef12',
      image: 'ghcr.io/user/deadline-board:0.1.0-abcdef12',
    });
    expect(createPlan({ ...base, changed: null })).toMatchObject({ app: true, tests: true });
  });
});

describe('release notes', () => {
  it('разбирает тип, область и признак несовместимости', () => {
    expect(parseCommit({ sha: 'a', subject: 'feat(api)!: новый формат' })).toEqual({
      sha: 'a',
      section: 'Новое',
      text: 'api: новый формат',
      breaking: true,
    });
    expect(parseCommit({ sha: 'a', subject: 'просто текст' }).section).toBe('Прочее');
  });

  it('группирует коммиты и экранирует разметку', () => {
    const notes = renderNotes(
      [
        { sha: '1111111111', subject: 'fix: тег <b>' },
        { sha: '2222222222', subject: 'feat: сортировка' },
      ],
      { projectUrl: 'https://github.com/u/p' },
    );
    expect(notes.indexOf('### Новое')).toBeLessThan(notes.indexOf('### Исправления'));
    expect(notes).toContain('тег \\<b\\>');
    expect(notes).toContain('[11111111](https://github.com/u/p/commit/1111111111)');
    expect(renderNotes([])).toBe('Изменений нет.\n');
  });
});

describe('уведомление', () => {
  const env = {
    GITHUB_SERVER_URL: 'https://github.com',
    GITHUB_REPOSITORY: 'user/deadline-board',
    GITHUB_REF_TYPE: 'branch',
    GITHUB_REF_NAME: 'feature/x_y',
    GITHUB_SHA: 'abcdef1234567890',
    GITHUB_RUN_ID: '42',
    GITHUB_WORKFLOW: 'CI',
    GITHUB_ACTOR: 'user',
    COMMIT_MESSAGE: 'feat: a_b (v1.0)\n\nподробности',
  };
  const results = {
    plan: { result: 'success', outputs: { version: '0.1.0-abc', contours: '["dev"]' } },
    checks: { result: 'failure', outputs: {} },
    deploy: { result: 'success', outputs: {} },
    release: { result: 'skipped', outputs: {} },
  };

  it('собирает упавшие джобы, версию и статус деплоя', () => {
    expect(summarize(results, false)).toEqual({
      failed: ['checks'],
      cancelled: false,
      version: '0.1.0-abc',
      deploy: 'dev: успешно (заглушка)',
    });
    expect(summarize({ audit: { result: 'cancelled' } }, true)).toMatchObject({
      cancelled: true,
      deploy: undefined,
    });
  });

  it('экранирует спецсимволы для Telegram', () => {
    expect(escapeV2('a_b (v1.0)!')).toBe('a\\_b \\(v1\\.0\\)\\!');
    const text = buildMessage(env, results, 'telegram');
    expect(text).toContain('*deadline\\-board: сборка упала*');
    expect(text).toContain('`feature/x_y`');
    expect(text).toContain('Упавшие джобы: checks');
    expect(text).not.toContain('подробности');
  });

  it('пишет обычный markdown для webhook', () => {
    const text = buildMessage(env, { plan: results.plan }, 'webhook');
    expect(text).toContain('**deadline-board: сборка прошла**');
    expect(text).toContain('(https://github.com/user/deadline-board/actions/runs/42)');
    expect(text).not.toContain('Деплой');
  });
});
