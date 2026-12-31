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

const RESULT = { success: 'успешно', failure: 'ошибка', cancelled: 'отменён' };

/** results: контекст needs из GitHub Actions, то есть {джоба: {result, outputs}}. */
export function summarize(results, deployEnabled) {
  const failed = Object.keys(results).filter((name) => results[name].result === 'failure');
  const cancelled = Object.values(results).some((job) => job.result === 'cancelled');
  const { version, contours = '[]' } = results.plan?.outputs ?? {};
  const status = RESULT[results.deploy?.result];
  const deploy =
    status && `${JSON.parse(contours).join(', ')}: ${status}${deployEnabled ? '' : ' (заглушка)'}`;
  return { failed, cancelled, version, deploy };
}

function headline({ failed, cancelled }) {
  if (failed.length > 0) return ['❌', 'сборка упала'];
  return cancelled ? ['⚠️', 'сборка отменена'] : ['✅', 'сборка прошла'];
}

export function buildMessage(env, results, target) {
  const f = target === 'telegram' ? telegram : markdown;
  const summary = summarize(results, env.DEPLOY_ENABLED === 'true');
  const [icon, title] = headline(summary);
  const project = `${env.GITHUB_SERVER_URL}/${env.GITHUB_REPOSITORY}`;
  const name = env.GITHUB_REPOSITORY.split('/')[1];
  const commitTitle = (env.COMMIT_MESSAGE ?? '').split('\n')[0];
  const commit = f.link(env.GITHUB_SHA.slice(0, 8), `${project}/commit/${env.GITHUB_SHA}`);

  const rows = [
    `${icon} ${f.bold(`${name}: ${title}`)}`,
    '',
    `Пайплайн: ${f.text(env.GITHUB_WORKFLOW)}`,
    `${env.GITHUB_REF_TYPE === 'tag' ? 'Тег' : 'Ветка'}: ${f.code(env.GITHUB_REF_NAME)}`,
    summary.version && `Версия: ${f.code(summary.version)}`,
    `Коммит: ${commit} ${f.text(commitTitle)}`,
    `Автор: ${f.text(env.GITHUB_ACTOR)}`,
    summary.deploy && `Деплой: ${f.text(summary.deploy)}`,
    summary.failed.length > 0 && `Упавшие джобы: ${f.text(summary.failed.join(', '))}`,
    '',
    f.link('Открыть запуск', `${project}/actions/runs/${env.GITHUB_RUN_ID}`),
  ];
  return rows.filter((row) => row !== false && row !== undefined).join('\n');
}
