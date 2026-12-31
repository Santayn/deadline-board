const { GITHUB_SERVER_URL, GITHUB_REPOSITORY, PAGES_URL } = process.env;
const repository = GITHUB_REPOSITORY && `${GITHUB_SERVER_URL}/${GITHUB_REPOSITORY}`;
// На GitHub Pages сайт лежит в каталоге с именем репозитория.
const site = new URL(PAGES_URL || 'http://localhost:3000');

/** @type {import('@docusaurus/types').Config} */
export default {
  title: 'Доска дедлайнов',
  tagline: 'Документация проекта и пайплайна',
  favicon: 'img/logo.svg',
  url: site.origin,
  baseUrl: `${site.pathname.replace(/\/$/, '')}/`,
  onBrokenLinks: 'throw',
  i18n: { defaultLocale: 'ru', locales: ['ru'] },
  // detect: файлы .md разбираются как обычный Markdown, без JSX.
  markdown: { mermaid: true, format: 'detect' },
  themes: ['@docusaurus/theme-mermaid'],
  presets: [
    [
      'classic',
      {
        docs: { routeBasePath: '/', sidebarPath: './sidebars.js' },
        blog: false,
        theme: { customCss: './src/css/custom.css' },
      },
    ],
  ],
  themeConfig: {
    colorMode: { respectPrefersColorScheme: true },
    navbar: {
      title: 'Доска дедлайнов',
      logo: { alt: '', src: 'img/logo.svg' },
      items: repository
        ? [
            { href: `${repository}/releases`, label: 'Релизы', position: 'right' },
            { href: repository, label: 'Репозиторий', position: 'right' },
          ]
        : [],
    },
    prism: { additionalLanguages: ['bash', 'json'] },
  },
};
