import { expect, it } from 'vitest';
import { siteUrl } from '../../website/site-url.js';

const env = { CI_PROJECT_ROOT_NAMESPACE: 'User', CI_PAGES_DOMAIN: 'gitlab.io' };

it.each([
  ['без GitLab', {}, 'http://localhost:3000', '/'],
  [
    'с уникальным доменом',
    {
      ...env,
      CI_PAGES_URL: 'https://board-1a2b.gitlab.io',
      CI_PAGES_HOSTNAME: 'board-1a2b.gitlab.io',
    },
    'https://board-1a2b.gitlab.io',
    '/',
  ],
  [
    'без уникального домена',
    { ...env, CI_PAGES_URL: 'https://user.gitlab.io/board', CI_PAGES_HOSTNAME: 'user.gitlab.io' },
    'https://user.gitlab.io',
    '/board/',
  ],
])('адрес сайта %s', (_name, variables, url, baseUrl) => {
  expect(siteUrl(variables)).toEqual({ url, baseUrl });
});
