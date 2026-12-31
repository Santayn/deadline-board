// node scripts/release-notes.js v1.2.0      заметки к одному релизу
// node scripts/release-notes.js --changelog вся история релизов страницей для сайта
import { execFileSync } from 'node:child_process';
import { renderNotes } from './lib/release-notes.js';

const RELEASE_TAG = /^v\d+\.\d+\.\d+$/;
const { GITHUB_SERVER_URL, GITHUB_REPOSITORY } = process.env;
const projectUrl = GITHUB_REPOSITORY && `${GITHUB_SERVER_URL}/${GITHUB_REPOSITORY}`;
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
const lines = (text) => text.split('\n').filter(Boolean);

/** Релизные теги, доступные из ref, от новых к старым. */
const releaseTags = (ref) =>
  lines(git('tag', '--merged', ref, '--sort=-version:refname')).filter((tag) =>
    RELEASE_TAG.test(tag),
  );

function notesFor(tag) {
  const tags = releaseTags(tag);
  const previous = tags[tags.indexOf(tag) + 1];
  const range = previous ? `${previous}..${tag}` : tag;
  const commits = lines(git('log', '--no-merges', '--format=%H%x09%s', range)).map((line) => {
    const [sha, ...subject] = line.split('\t');
    return { sha, subject: subject.join(' ') };
  });
  return renderNotes(commits, { projectUrl });
}

function changelog() {
  const releases = releaseTags('HEAD').map((tag) => {
    const date = git('log', '-1', '--format=%cs', tag);
    return `## ${tag} (${date})\n\n${notesFor(tag)}`;
  });
  const body = releases.length ? releases.join('\n') : 'Релизов пока нет.\n';
  return `---\nsidebar_position: 90\n---\n\n# История изменений\n\n${body}`;
}

const argument = process.argv[2];
if (argument === '--changelog') {
  process.stdout.write(changelog());
} else if (RELEASE_TAG.test(argument ?? '')) {
  process.stdout.write(notesFor(argument));
} else {
  console.error('Укажите тег вида v1.2.3 или --changelog');
  process.exit(1);
}
