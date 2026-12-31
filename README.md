# Доска дедлайнов

[![CI](https://github.com/Santayn/deadline-board/actions/workflows/ci.yml/badge.svg?branch=master)](https://github.com/Santayn/deadline-board/actions/workflows/ci.yml)
[![Релиз](https://img.shields.io/github/v/release/Santayn/deadline-board?label=%D1%80%D0%B5%D0%BB%D0%B8%D0%B7)](https://github.com/Santayn/deadline-board/releases)

Небольшой сервис для учёта учебных дедлайнов и полный пайплайн GitHub Actions для него: проверки, сборка образа, деплой на три контура, релизы и [документация](https://santayn.github.io/deadline-board/).

## Запуск

```bash
npm ci
npm run build
npm start
```

Откройте `http://localhost:3000`.

## Что где лежит

| Путь | Содержимое |
| --- | --- |
| `src`, `tests` | Приложение на TypeScript и тесты |
| `.github` | Пайплайн |
| `scripts` | План запуска, заметки к релизу, уведомления |
| `deploy` | Файл Compose и скрипт деплоя |
| `website` | Документация на Docusaurus |
| `REPORT.md` | Отчёт по заданию |

## Документация

- [Как устроен пайплайн](website/docs/pipeline.md)
- [Правила запуска](website/docs/rules.md)
- [Деплой и релизы](website/docs/deploy.md)
- [Настройка с нуля](website/docs/setup.md)
