const SECTIONS = [
  ['feat', 'Новое'],
  ['fix', 'Исправления'],
  ['perf', 'Производительность'],
  ['refactor', 'Рефакторинг'],
  ['docs', 'Документация'],
  ['test', 'Тесты'],
  ['ci', 'CI/CD'],
];
const OTHER = 'Прочее';

/** Разбирает заголовок коммита вида «feat(api)!: текст». */
export function parseCommit({ sha, subject }) {
  const match = /^(\w+)(?:\(([^)]+)\))?(!)?:\s*(.+)$/.exec(subject);
  if (!match) return { sha, section: OTHER, text: subject, breaking: false };
  const [, type, scope, bang, text] = match;
  const section = SECTIONS.find(([name]) => name === type.toLowerCase())?.[1] ?? OTHER;
  return { sha, section, text: scope ? `${scope}: ${text}` : text, breaking: Boolean(bang) };
}

const escapeMarkdown = (text) => text.replace(/([\\`*_[\]<>{}])/g, '\\$1');

export function renderNotes(commits, { projectUrl } = {}) {
  if (commits.length === 0) return 'Изменений нет.\n';
  const parsed = commits.map(parseCommit);
  const line = ({ sha, text }) => {
    const short = sha.slice(0, 8);
    const ref = projectUrl ? `[${short}](${projectUrl}/-/commit/${sha})` : short;
    return `- ${escapeMarkdown(text)} (${ref})`;
  };
  const block = (title, items) =>
    items.length ? `### ${title}\n\n${items.map(line).join('\n')}\n` : '';

  return [
    block(
      'Несовместимые изменения',
      parsed.filter((commit) => commit.breaking),
    ),
    ...[...SECTIONS.map(([, title]) => title), OTHER].map((title) =>
      block(
        title,
        parsed.filter((commit) => commit.section === title && !commit.breaking),
      ),
    ),
  ]
    .filter(Boolean)
    .join('\n');
}
