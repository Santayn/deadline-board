import { siteUrl } from './site-url.js';

const repository = process.env.CI_PROJECT_URL;

/** @type {import('@docusaurus/types').Config} */
export default {
  title: 'Доска дедлайнов',
  tagline: 'Документация проекта и пайплайна',
  favicon: 'img/logo.svg',
  ...siteUrl(process.env),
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
            { href: `${repository}/-/releases`, label: 'Релизы', position: 'right' },
            { href: repository, label: 'Репозиторий', position: 'right' },
          ]
        : [],
    },
    prism: { additionalLanguages: ['bash', 'json'] },
  },
};
