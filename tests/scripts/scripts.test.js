import { describe, expect, it } from 'vitest';
import { buildMessage, escapeV2, summarizeJobs } from '../../scripts/lib/notify.js';
import { parseCommit, renderNotes } from '../../scripts/lib/release-notes.js';
import { hasCritical, toCodeQuality } from '../../scripts/lib/sast.js';
import { resolveVersion } from '../../scripts/lib/version.js';

describe('версия', () => {
  it('берётся из тега, а без него из package.json и коммита', () => {
    expect(resolveVersion({ tag: 'v1.2.3', packageVersion: '0.1.0', sha: 'abc' })).toBe('1.2.3');
    expect(resolveVersion({ packageVersion: '0.1.0', sha: 'abc' })).toBe('0.1.0-abc');
    expect(resolveVersion({ tag: 'test', packageVersion: '0.1.0' })).toBe('0.1.0-local');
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
      { projectUrl: 'https://gitlab.com/u/p' },
    );
    expect(notes.indexOf('### Новое')).toBeLessThan(notes.indexOf('### Исправления'));
    expect(notes).toContain('тег \\<b\\>');
    expect(notes).toContain('[11111111](https://gitlab.com/u/p/-/commit/1111111111)');
    expect(renderNotes([])).toBe('Изменений нет.\n');
  });
});

describe('отчёт SAST', () => {
  const report = {
    vulnerabilities: [
      {
        name: 'Path traversal',
        severity: 'High',
        location: { file: 'src/a.ts', start_line: 7 },
        identifiers: [{ value: 'rule-1' }],
      },
    ],
  };

  it('переводится в формат Code Quality', () => {
    expect(toCodeQuality(report)).toMatchObject([
      {
        description: 'SAST: Path traversal',
        check_name: 'rule-1',
        severity: 'critical',
        location: { path: 'src/a.ts', lines: { begin: 7 } },
      },
    ]);
    expect(toCodeQuality({})).toEqual([]);
  });

  it('блокирует только критические уязвимости', () => {
    expect(hasCritical(report)).toBe(false);
    expect(hasCritical({ vulnerabilities: [{ severity: 'Critical' }] })).toBe(true);
  });
});

describe('уведомление', () => {
  const env = {
    PIPELINE_RESULT: 'failed',
    CI_PROJECT_NAME: 'deadline-board',
    CI_PROJECT_URL: 'https://gitlab.com/u/p',
    CI_PIPELINE_URL: 'https://gitlab.com/u/p/-/pipelines/1',
    CI_COMMIT_REF_NAME: 'feature/x_y',
    CI_COMMIT_SHA: 'abcdef',
    CI_COMMIT_SHORT_SHA: 'abc',
    CI_COMMIT_TITLE: 'feat: a_b (v1.0)',
    APP_VERSION: '0.1.0-abc',
  };
  const jobs = [
    { name: 'lint', status: 'failed' },
    { name: 'sonar', status: 'failed', allow_failure: true },
    { name: 'deploy:stub: [dev, 8081]', status: 'success' },
    { name: 'deploy: [prod, 8083]', status: 'manual' },
  ];

  it('собирает статусы деплоя и упавшие джобы', () => {
    expect(summarizeJobs(jobs)).toEqual({
      deploys: ['dev: успешно (заглушка)', 'prod: ждёт ручного запуска'],
      failed: ['lint'],
    });
  });

  it('экранирует спецсимволы для Telegram', () => {
    expect(escapeV2('a_b (v1.0)!')).toBe('a\\_b \\(v1\\.0\\)\\!');
    const text = buildMessage(env, jobs, 'telegram');
    expect(text).toContain('*deadline\\-board: сборка упала*');
    expect(text).toContain('`feature/x_y`');
    expect(text).toContain('Упавшие джобы: lint');
  });

  it('пишет обычный markdown для webhook', () => {
    const text = buildMessage({ ...env, PIPELINE_RESULT: 'success' }, [], 'webhook');
    expect(text).toContain('**deadline-board: сборка прошла**');
    expect(text).not.toContain('Деплой');
  });
});
