# Отчёт по практическому заданию CI/CD

- **Платформа:** GitHub Actions
- **Репозиторий:** https://github.com/Santayn/deadline-board
- **Документация:** https://santayn.github.io/deadline-board/
- **Релиз:** https://github.com/Santayn/deadline-board/releases/tag/v1.0.0
- **Проект:** «Доска дедлайнов», сервис на TypeScript и Node.js

## Что сделано

Пайплайн проверяет код, собирает Docker-образ, выбирает контур по ветке, выпускает релизы с заметками и публикует документацию. Повторяющиеся части вынесены в шаблоны, правила запуска покрыты тестами.

Деплой сейчас работает как заглушка. Реальный деплой на виртуальную машину и уведомления описаны в коде, но ещё не подключены. В таблице это отмечено.

## Запуски для проверки

| Запуск | Что в нём видно |
| --- | --- |
| [Ветка feature/greeting][feature] | Проверка имени ветки, unit-тесты, предупреждение линтера, деплой на dev |
| [Pull request 1][pr] | Замечание code scanning в коде, список проверок |
| [Пуш в master][master] | Unit-тесты пропущены, деплой на test |
| [Релиз v1.0.0][release-run] | Сборка, деплой на prod, создание релиза |
| [Публикация документации][docs-run] | Сборка Docusaurus и Pages |
| [Проверка по расписанию][nightly] | Аудит зависимостей, gitleaks, CodeQL |

## Выполнение по пунктам

Пути указаны относительно `.github/workflows`, если не сказано иное.

| Пункт | Как сделано | Где в коде | Подтверждение |
| --- | --- | --- | --- |
| 1.1 Сборка | Джобы `build` и `image` | `ci.yml` | [Запуск][release-run] |
| 1.2 Артефакты | `dist` передаётся из `build` в `image` и `release`, `coverage` сохраняется после тестов | `ci.yml` | [Блок Artifacts][release-run] |
| 1.3 Шаги и `needs` | Зависимости заданы через `needs`, независимые проверки идут параллельно | `ci.yml` | [Схема запуска][release-run] |
| 1.4 Переменные и секреты | Встроенные `GITHUB_*`, `GITHUB_TOKEN`, `vars` и `secrets` | `ci.yml`, `_notify.yml` | [Запуск][release-run] |
| 2.1 Заглушка деплоя | Джоба `stub` для dev, test и prod | `_deploy.yml` | [dev][feature], [test][master], [prod][release-run] |
| 2.2 Реальный деплой | Скрипт с проверкой версии и откатом готов. **На машине не запускался** | `_deploy.yml`, `deploy/deploy.sh` | Нет |
| 3.1 Уведомления | Отправка в Telegram или webhook с markdown готова. **Канал не подключён** | `_notify.yml`, `scripts/notify.js` | Нет |
| 3.2 Версия и статус деплоя | Значок релиза, окружения GitHub, версия на странице приложения | `_deploy.yml`, `README.md` | [Окружения][deployments] |
| 4.1 Шаблоны джоб | Составное действие и вызываемые workflow: аналог `extends` | `.github/actions/setup`, `_*.yml` | [Запуск][release-run] |
| 4.2 Несколько файлов | Подключение через `uses: ./.github/workflows/...`: аналог `include` | `ci.yml`, `nightly.yml` | [Запуск][nightly] |
| 4.4 Matrix для контура | Матрица `contour`, список вычисляет джоба `plan` | `ci.yml` | [Запуск][release-run] |
| 5.1 Линтер | ESLint | `ci.yml` | [Предупреждение внизу страницы][feature] |
| 5.2 Unit-тесты | Все ветки, кроме `master` | `ci.yml` | [Есть на ветке][feature], [нет на master][master] |
| 5.3 Code Quality в pull request | ESLint и Hadolint через SARIF и code scanning | `code-scanning.yml` | [Замечание в коде][pr] |
| 6.1 SAST | CodeQL для кода и самих workflow | `code-scanning.yml` | [Запуск][nightly] |
| 6.2 Поиск секретов | gitleaks по всей истории | `_secrets-scan.yml` | [Запуск][release-run] |
| 7.1 Имя ветки | Джоба `branch-name`, выбор контура по ветке | `ci.yml`, `scripts/lib/plan.js` | [Запуск][feature] |
| 7.2 Изменённые файлы | Джоба `plan` и фильтр `paths` | `scripts/lib/plan.js`, `docs.yml` | [Тесты правил][plan-tests] |
| 7.3 Переменные окружения | `DEPLOY_ENABLED` переключает заглушку и деплой, `SONAR_PROJECT_KEY` включает `sonar` | `_deploy.yml`, `ci.yml` | [Джобы `vm` и `sonar` пропущены][release-run] |
| 7.4 Расписание | Каждую ночь: зависимости, секреты, код | `nightly.yml` | [Запуск вручную][nightly] |
| 8.1 Release Notes по коммитам | Скрипт группирует коммиты между тегами | `scripts/release-notes.js` | [Релиз][release] |
| 8.2 Заметки в интерфейсе | Джоба `release` заполняет GitHub Release | `ci.yml` | [Релиз][release] |
| 8.3 Документация на Pages | Публикация через GitHub Actions | `docs.yml` | [Сайт][site] |
| 8.4 Docusaurus | Сайт со схемой пайплайна и историей изменений | `website/` | [Сайт][site], [история][changelog] |
| 9.1 Дополнительные интеграции | Hadolint для Dockerfile, аудит зависимостей npm | `code-scanning.yml`, `nightly.yml` | [Запуск][nightly] |

## Решения, которые стоит пояснить

**План запуска вынесен в отдельную джобу.** Скрипт `scripts/plan.js` сравнивает файлы, выбирает контуры и вычисляет версию. Правила лежат в одном месте и проверяются unit-тестами, а не только пушем в репозиторий.

**Сборка выполняется один раз.** Docker-образ и архив релиза собираются из одного артефакта `dist`, поэтому в них одинаковый код.

**Уязвимости в зависимостях сайта не роняют ночную проверку.** Они есть у пакетов Docusaurus, которые нужны только при сборке. Сам сайт раздаётся как статика, поэтому джоба `audit website` предупреждает, но не останавливает запуск.

**Деплой рассчитан на раннер на самой машине.** Раннер сам подключается к GitHub, поэтому виртуальной машине не понадобится доступ из интернета.

[feature]: https://github.com/Santayn/deadline-board/actions/runs/52976278753
[pr]: https://github.com/Santayn/deadline-board/pull/1
[master]: https://github.com/Santayn/deadline-board/actions/runs/52978870844
[release-run]: https://github.com/Santayn/deadline-board/actions/runs/52979134303
[docs-run]: https://github.com/Santayn/deadline-board/actions/runs/52979375900
[nightly]: https://github.com/Santayn/deadline-board/actions/runs/52979460436
[release]: https://github.com/Santayn/deadline-board/releases/tag/v1.0.0
[deployments]: https://github.com/Santayn/deadline-board/deployments
[plan-tests]: https://github.com/Santayn/deadline-board/blob/master/tests/scripts/scripts.test.js
[site]: https://santayn.github.io/deadline-board/
[changelog]: https://santayn.github.io/deadline-board/changelog/
