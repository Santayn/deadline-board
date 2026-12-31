# Доска дедлайнов

[![Пайплайн](https://gitlab.com/ВАШ_ЛОГИН/deadline-board/badges/master/pipeline.svg)](https://gitlab.com/ВАШ_ЛОГИН/deadline-board/-/pipelines)
[![Релиз](https://gitlab.com/ВАШ_ЛОГИН/deadline-board/-/badges/release.svg)](https://gitlab.com/ВАШ_ЛОГИН/deadline-board/-/releases)

Небольшой сервис для учёта учебных дедлайнов и полный пайплайн GitLab CI для него: проверки, сборка образа, деплой на три контура, релизы и документация.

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
| `.gitlab-ci.yml`, `.gitlab/ci` | Пайплайн |
| `scripts` | Версия, заметки к релизу, отчёт SAST, уведомления |
| `deploy` | Файл Compose и скрипт деплоя |
| `website` | Документация на Docusaurus |
| `REPORT.md` | Отчёт по заданию |

## Документация

- [Как устроен пайплайн](website/docs/pipeline.md)
- [Правила запуска](website/docs/rules.md)
- [Деплой и релизы](website/docs/deploy.md)
- [Настройка с нуля](website/docs/setup.md)
