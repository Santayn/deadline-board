/** Экранирование по правилам Telegram MarkdownV2. */
export const escapeV2 = (text) => String(text).replace(/[_*[\]()~`>#+\-=|{}.!\\]/g, '\\$&');

const telegram = {
  text: escapeV2,
  bold: (value) => `*${escapeV2(value)}*`,
  code: (value) => `\`${String(value).replace(/[`\\]/g, '\\$&')}\``,
  link: (value, url) => `[${escapeV2(value)}](${url.replace(/[)\\]/g, '\\$&')})`,
};

const markdown = {
  text: (value) => String(value).replace(/([\\`*_[\]<>])/g, '\\$1'),
  bold: (value) => `**${markdown.text(value)}**`,
  code: (value) => `\`${String(value).replaceAll('`', "'")}\``,
  link: (value, url) => `[${markdown.text(value)}](${url})`,
};

const JOB_STATUS = {
  success: 'успешно',
  failed: 'ошибка',
  manual: 'ждёт ручного запуска',
  running: 'выполняется',
  canceled: 'отменён',
  skipped: 'пропущен',
};

/** Достаёт из списка джоб упавшие и статусы деплоя: «deploy: [test, 8082]», «deploy:stub: [dev, 8081]». */
export function summarizeJobs(jobs) {
  const deploys = [];
  for (const job of jobs) {
    const match = /^deploy(:stub)?: \[(\w+)/.exec(job.name);
    if (!match) continue;
    const status = JOB_STATUS[job.status] ?? job.status;
    deploys.push(`${match[2]}: ${status}${match[1] ? ' (заглушка)' : ''}`);
  }
  const failed = jobs.filter((job) => job.status === 'failed' && !job.allow_failure);
  return { deploys, failed: failed.map((job) => job.name) };
}

export function buildMessage(env, jobs, target) {
  const f = target === 'telegram' ? telegram : markdown;
  const ok = env.PIPELINE_RESULT === 'success';
  const { deploys, failed } = summarizeJobs(jobs);
  const ref = env.CI_COMMIT_TAG ? 'Тег' : 'Ветка';
  const rows = [
    `${ok ? '✅' : '❌'} ${f.bold(`${env.CI_PROJECT_NAME}: ${ok ? 'сборка прошла' : 'сборка упала'}`)}`,
    '',
    `${ref}: ${f.code(env.CI_COMMIT_REF_NAME)}`,
    env.APP_VERSION && `Версия: ${f.code(env.APP_VERSION)}`,
    `Коммит: ${f.link(env.CI_COMMIT_SHORT_SHA, `${env.CI_PROJECT_URL}/-/commit/${env.CI_COMMIT_SHA}`)} ${f.text(env.CI_COMMIT_TITLE ?? '')}`,
    `Автор: ${f.text(env.GITLAB_USER_NAME ?? '')}`,
    deploys.length > 0 && `Деплой: ${f.text(deploys.join(', '))}`,
    failed.length > 0 && `Упавшие джобы: ${f.text(failed.join(', '))}`,
    '',
    f.link('Открыть пайплайн', env.CI_PIPELINE_URL),
  ];
  return rows.filter((row) => row !== false && row !== undefined).join('\n');
}
