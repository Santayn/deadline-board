const PIPELINE_FILES = [/^\.github\//];
const COMMON = [/^src\//, /^package(-lock)?\.json$/, /^tsconfig.*\.json$/, ...PIPELINE_FILES];
const APP_FILES = [...COMMON, /^deploy\//, /^Dockerfile$/, /^\.dockerignore$/];
const TEST_FILES = [...COMMON, /^tests\//, /^scripts\//, /^vitest\.config\.ts$/];
const RELEASE_TAG = /^v(\d+\.\d+\.\d+)$/;

/** Какой контур доступен из какой ветки или тега. */
export function contoursFor({ refType, refName }) {
  if (refType === 'tag') return RELEASE_TAG.test(refName) ? ['prod'] : [];
  if (refName === 'master' || refName.startsWith('release/')) return ['test'];
  return /^(feature|bugfix|hotfix)\//.test(refName) ? ['dev'] : [];
}

/** Тег v1.2.3 даёт версию 1.2.3, остальные коммиты: версию из package.json и хеш коммита. */
export function versionFor({ refType, refName, sha, packageVersion }) {
  const release = refType === 'tag' && RELEASE_TAG.exec(refName);
  return release ? release[1] : `${packageVersion}-${sha.slice(0, 8)}`;
}

/** changed: список изменённых файлов или null, если сравнивать не с чем и запускать нужно всё. */
export function createPlan({ refType, refName, sha, packageVersion, repository, changed }) {
  const touches = (patterns) =>
    changed === null || changed.some((file) => patterns.some((pattern) => pattern.test(file)));
  const app = touches(APP_FILES);
  const version = versionFor({ refType, refName, sha, packageVersion });
  return {
    app,
    tests: touches(TEST_FILES),
    contours: app ? contoursFor({ refType, refName }) : [],
    version,
    image: `ghcr.io/${repository.toLowerCase()}:${version}`,
  };
}
