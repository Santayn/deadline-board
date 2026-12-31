# Отчёт по практическому заданию CI/CD

- **Платформа:** GitLab CI
- **Репозиторий:** https://gitlab.com/ВАШ_ЛОГИН/deadline-board
- **Документация:** ССЫЛКА_НА_PAGES
- **Проект:** «Доска дедлайнов», сервис на TypeScript и Node.js

## Что сделано

Пайплайн проверяет код, собирает Docker-образ, разворачивает его на контурах dev, test и prod, выпускает релизы с заметками и публикует документацию. Конфигурация разложена по файлам в `.gitlab/ci`, повторяющиеся части вынесены в шаблоны.

## Выполнение по пунктам

В последнем столбце — ссылка на джобу или снимок экрана.

| Пункт | Как сделано | Где смотреть в коде | Подтверждение |
| --- | --- | --- | --- |
| 1.1 Сборка | Джобы `build` и `docker-image` | `.gitlab/ci/build.yml` | |
| 1.2 Артефакты | `dist/` передаётся из `build` в `docker-image` и `release-package`, версия — через dotenv | `.gitlab/ci/build.yml`, `prepare.yml` | |
| 1.3 Стадии и `needs` | 7 стадий, зависимости заданы через `needs`, в том числе необязательные | все файлы `.gitlab/ci` | |
| 1.4 Переменные и секреты | Предопределённые `CI_*`, токены в переменных проекта | `build.yml`, `notify.yml` | |
| 2.1 Заглушка деплоя | `deploy:stub` для dev, test и prod | `.gitlab/ci/deploy.yml` | |
| 2.2 Реальный деплой | `deploy` на виртуальную машину с проверкой версии и откатом | `deploy.yml`, `deploy/deploy.sh` | |
| 3.1 Уведомления | Telegram в MarkdownV2 или webhook | `notify.yml`, `scripts/notify.js` | |
| 3.2 Версия и статус деплоя | Окружения GitLab, значок релиза, версия на странице и в сообщении | `deploy.yml`, `README.md` | |
| 4.1 Шаблоны джоб | `extends`, `!reference`, шаблон с `spec:inputs` | `templates/`, `rules.yml` | |
| 4.2 Несколько файлов | `include:local` и `include:template` | `.gitlab-ci.yml` | |
| 4.4 Matrix | `parallel:matrix` с контуром и портом | `deploy.yml` | |
| 5.1 Линтер | ESLint и Hadolint | `quality.yml` | |
| 5.2 Unit-тесты | Все ветки, кроме `master`; отчёты JUnit и Cobertura | `quality.yml`, `rules.yml` | |
| 5.3 Code Quality в MR | Отчёты ESLint, Hadolint и SAST в одном виджете | `quality.yml`, `security.yml` | |
| 6.1 SAST | Шаблон GitLab с Semgrep | `security.yml` | |
| 6.2 Поиск секретов | gitleaks по всей истории | `security.yml` | |
| 7.1 Имя ветки | Джоба `branch-name` и правила контуров | `prepare.yml`, `rules.yml` | |
| 7.2 Изменённые файлы | `rules:changes` для сборки, тестов и документации | `rules.yml` | |
| 7.3 Переменные окружения | `DEPLOY_ENABLED`, токены уведомлений и Sonar | `rules.yml`, `deploy.yml` | |
| 7.4 Расписание | Дочерний пайплайн с проверкой зависимостей | `nightly.yml`, `children/` | |
| 8.1 Release Notes по коммитам | Скрипт группирует коммиты между тегами | `scripts/release-notes.js` | |
| 8.2 Заметки в интерфейсе | Джоба `release` с ключевым словом `release` | `release.yml` | |
| 8.3 Документация на Pages | Джоба `pages` | `docs.yml` | |
| 8.4 Docusaurus | Сайт со схемой пайплайна и историей изменений | `website/` | |
| 9.1 Дополнительные интеграции | Hadolint; SonarQube Cloud при наличии токена | `quality.yml` | |

## Возможности GitLab CI, для которых в GitHub Actions нет прямой замены

- Виджеты Code Quality, тестов и покрытия прямо в merge request.
- `extends` и `!reference` для наследования джоб и отдельных правил.
- `rules:changes` у каждой джобы, а не у всего пайплайна.
- Ключевое слово `release`, которое создаёт релиз без сторонних действий.
- Дочерний пайплайн через `trigger:include`.

## Решения, которые стоит пояснить

**Правила контуров зависят от матрицы.** GitLab вычисляет `rules` для каждого значения `parallel:matrix`. Поэтому одна джоба описывает три контура, а доступность каждого решает переменная `DEPLOY_ENV`.

**Отчёт SAST переводится в Code Quality.** На бесплатном тарифе GitLab не показывает SAST в merge request. Скрипт `scripts/sast-report.js` переводит отчёт в формат, который виден в виджете.

**Линтер работает и на `master`.** GitLab сравнивает отчёт из merge request с отчётом целевой ветки, чтобы выделить новые замечания.

**Деплой идёт через раннер на самой машине.** Раннер сам подключается к GitLab, поэтому виртуальной машине не нужен доступ из интернета.
