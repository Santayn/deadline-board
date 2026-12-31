/** Тег v1.2.3 даёт версию 1.2.3, любой другой коммит: версия из package.json и хеш коммита. */
export function resolveVersion({ tag, packageVersion, sha }) {
  const match = /^v(\d+\.\d+\.\d+)$/.exec(tag ?? '');
  return match ? match[1] : `${packageVersion}-${sha || 'local'}`;
}
