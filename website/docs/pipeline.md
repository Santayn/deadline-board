---
sidebar_position: 3
title: Пайплайн
---

# Пайплайн

Точка входа — файл `.gitlab-ci.yml`. В нём только стадии, правила запуска пайплайна и список подключаемых файлов. Джобы разложены по темам в каталоге `.gitlab/ci`.

## Схема

```mermaid
flowchart LR
  subgraph prepare
    branch-name
    version
  end
  subgraph test
    checks["lint, typecheck, format"]
    unit-tests
    gitleaks
    sast["semgrep-sast → sast-report"]
    dockerfile-lint
  end
  subgraph build
    app[build]
    docs-build
  end
  branch-name --> app
  version --> app
  checks --> app
  unit-tests --> app
  gitleaks --> app
  sast --> app
  dockerfile-lint --> app
  app -->|dist/| docker-image
  docker-image --> deploy
  docker-image --> release
  app -->|dist/| release-package --> release
  release-notes --> release
  docs-build -->|website/build| pages
  release --> pages
```

Стрелки соответствуют ключевому слову `needs`. Джоба стартует, как только готовы её зависимости, а не вся предыдущая стадия.

## Джобы

| Джоба | Что делает | Что передаёт дальше |
| --- | --- | --- |
| `branch-name` | Проверяет имя ветки | |
| `version` | Вычисляет версию из тега или коммита | `APP_VERSION` через отчёт dotenv |
| `lint` | ESLint | Отчёт Code Quality |
| `typecheck`, `format` | Проверка типов и стиля | |
| `dockerfile-lint` | Hadolint для Dockerfile | Отчёт Code Quality |
| `unit-tests` | Тесты и покрытие | Отчёты JUnit и Cobertura |
| `semgrep-sast` | SAST из шаблона GitLab | `gl-sast-report.json` |
| `sast-report` | Переводит отчёт SAST в Code Quality | Отчёт Code Quality |
| `gitleaks` | Ищет секреты во всей истории Git | Отчёт JUnit |
| `sonar` | Анализ в SonarQube Cloud, если задан токен | |
| `build` | Компилирует TypeScript | Артефакт `dist/` |
| `docker-image` | Собирает образ из `dist/` | Образ в Container Registry |
| `deploy:stub`, `deploy` | Заглушка или реальный деплой | Окружение в GitLab |
| `release-notes`, `release-package`, `release` | Заметки, архив и сам релиз | Страница Releases |
| `docs-build`, `pages` | Собирают и публикуют этот сайт | Сайт на GitLab Pages |
| `notify-success`, `notify-failure` | Сообщение в Telegram или webhook | |
| `nightly` | Дочерний пайплайн с проверкой зависимостей | |

## Шаблоны

- `.node` задаёт кэш npm и установку зависимостей. Его наследуют через `extends`.
- `templates/npm-check.yml` принимает параметры через `spec:inputs`. Он подключён дважды и создаёт джобы `typecheck` и `format`.
- `rules.yml` хранит общие правила. Джобы берут их через `!reference`.
- `.deploy` содержит матрицу контуров и общий порядок деплоя для заглушки и реальной джобы.

## Как SAST попадает в merge request

На бесплатном тарифе GitLab не показывает результаты SAST в merge request, а виджет Code Quality показывает. Поэтому `sast-report` переводит отчёт в формат Code Quality. Критическая уязвимость останавливает пайплайн, остальные видны в виджете.
