/**
 * Адрес сайта для Docusaurus из переменных GitLab.
 * С уникальным доменом Pages сайт лежит в корне, без него в каталоге с именем проекта.
 */
export function siteUrl(env) {
  if (!env.CI_PAGES_URL) return { url: 'http://localhost:3000', baseUrl: '/' };

  const pages = new URL(env.CI_PAGES_URL);
  const namespaceHost =
    `${env.CI_PROJECT_ROOT_NAMESPACE}.${env.CI_PAGES_DOMAIN}`.toLowerCase();
  const host = env.CI_PAGES_HOSTNAME || pages.hostname;
  if (host !== namespaceHost) return { url: `${pages.protocol}//${host}`, baseUrl: '/' };

  const path = pages.pathname.replace(/\/$/, '');
  return { url: pages.origin, baseUrl: `${path}/` };
}
