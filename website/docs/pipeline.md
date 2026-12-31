---
sidebar_position: 3
title: Пайплайн
---

# Пайплайн

Главный файл — `.github/workflows/ci.yml`. Он запускается при каждом пуше ветки или тега.

## Схема

```mermaid
flowchart LR
  branch-name --> build
  plan --> unit-tests --> build
  checks["lint, typecheck, format"] --> build
  secrets-scan --> build
  plan --> build
  build -->|артефакт dist| image
  image --> deploy["deploy (matrix)"]
  image --> release
  build -->|артефакт dist| release
  release -->|запускает| docs["docs.yml"]
  deploy --> notify
  release --> notify
```

Стрелки соответствуют ключевому слову `needs`. Джобы без зависимостей стартуют сразу и идут параллельно.

## Файлы

| Файл | Когда запускается | Что делает |
| --- | --- | --- |
| `ci.yml` | Любой пуш, вручную | Проверки, сборка, деплой, релиз |
| `code-scanning.yml` | Pull request, пуш в `master` | ESLint, Hadolint и CodeQL с отчётом в pull request |
| `docs.yml` | Изменения в `website`, после релиза | Собирает и публикует этот сайт |
| `nightly.yml` | Каждую ночь, вручную | Проверяет зависимости, секреты и уязвимости |
| `deploy.yml` | Вручную | Разворачивает выбранную версию на выбранный контур |

## Джобы главного пайплайна

| Джоба | Что делает | Что передаёт дальше |
| --- | --- | --- |
| `branch-name` | Проверяет имя ветки | |
| `plan` | Сравнивает файлы, выбирает контуры, вычисляет версию | Выходные значения джобы |
| `checks` | Матрица из трёх проверок: линтер, типы, стиль | |
| `unit-tests` | Тесты и покрытие | Артефакт `coverage` |
| `secrets-scan` | Ищет секреты во всей истории Git через gitleaks | |
| `sonar` | Анализ в SonarQube Cloud, если он настроен | |
| `build` | Компилирует TypeScript | Артефакт `dist` |
| `image` | Собирает Docker-образ из `dist` | Образ в GitHub Container Registry |
| `deploy` | Заглушка или реальный деплой | Окружение в GitHub |
| `release` | Создаёт релиз с заметками и архивом | Страница Releases |
| `notify` | Сообщение в Telegram или webhook | |

## Шаблоны

В GitHub Actions нет `extends` и `include`, их роль выполняют две другие возможности.

- **Составное действие** `.github/actions/setup` ставит Node.js, кэш и зависимости. Его используют все джобы, которым нужны npm-пакеты.
- **Вызываемые workflow** — файлы `_deploy.yml`, `_notify.yml` и `_secrets-scan.yml`. Другие файлы подключают их через `uses` и передают параметры.

Файл `code-scanning.yml` тоже вызывается из ночного пайплайна.

## Качество кода и SAST в pull request

ESLint, Hadolint и CodeQL сохраняют результат в формате SARIF. GitHub показывает новые замечания прямо в коде pull request, а полный список хранит на вкладке **Security → Code scanning**.
