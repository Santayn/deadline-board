---
sidebar_position: 6
title: Настройка с нуля
---

# Настройка с нуля

Инструкция ведёт от пустого проекта в GitLab до релиза с документацией. Шаги 1–5 обязательны, остальные добавляют отдельные возможности.

## 1. Создать проект

1. На gitlab.com нажмите **New project → Create blank project**.
2. Имя: `deadline-board`. Видимость: **Public**.
3. Снимите галочку **Initialize repository with a README**: репозиторий должен быть пустым.

## 2. Выбрать раннер

Раннер — программа, которая выполняет джобы. Есть два варианта.

**Вариант А, раннеры GitLab.** Они уже включены. Новый аккаунт GitLab просит подтвердить телефоном или картой, и без этого пайплайн не запустится. Если подтверждение прошло, переходите к шагу 3.

**Вариант Б, свой раннер на виртуальной машине.** Подтверждение не нужно. На машине должен стоять Docker, желательно от 4 ГБ памяти: сборка документации требовательна.

Скачайте раннер и сделайте файл исполняемым:

```bash
sudo curl -L --output /usr/local/bin/gitlab-runner "https://s3.dualstack.us-east-1.amazonaws.com/gitlab-runner-downloads/latest/binaries/gitlab-runner-linux-amd64"
sudo chmod +x /usr/local/bin/gitlab-runner
```

Создайте для него пользователя и дайте доступ к Docker:

```bash
sudo useradd --comment 'GitLab Runner' --create-home gitlab-runner --shell /bin/bash
sudo usermod -aG docker gitlab-runner
```

Удалите файл, из-за которого shell-раннер на Ubuntu падает с ошибкой `prepare environment`:

```bash
sudo rm -f /home/gitlab-runner/.bash_logout
```

Установите и запустите службу:

```bash
sudo gitlab-runner install --user=gitlab-runner --working-directory=/home/gitlab-runner
sudo gitlab-runner start
```

Теперь зарегистрируйте раннер:

1. В проекте откройте **Settings → CI/CD → Runners** и нажмите **New project runner** (или **Create project runner**).
2. Включите **Run untagged jobs**, теги не указывайте, создайте раннер.
3. Скопируйте токен, он начинается с `glrt-`.
4. Выполните на машине, подставив токен:

```bash
sudo gitlab-runner register --non-interactive \
  --url https://gitlab.com \
  --token ТОКЕН \
  --executor docker \
  --docker-image node:22-alpine \
  --docker-privileged \
  --docker-volumes /certs/client \
  --docker-volumes /cache
```

5. В том же разделе отключите раннеры GitLab: **Instance runners → Turn on instance runners for this project**.

:::warning
Ключ `--docker-privileged` нужен для сборки Docker-образов внутри джобы. Он даёт джобам почти полный доступ к машине, поэтому используйте учебную виртуальную машину без ценных данных и никому не давайте права на пуш в проект.
:::

## 3. Подставить свой логин

Откройте `README.md` и `REPORT.md` и замените `ВАШ_ЛОГИН` на свой логин GitLab. Заработают значки и ссылки.

## 4. Отправить код

В папке проекта:

```bash
git init -b master
git add .
git commit -m "feat: доска дедлайнов и пайплайн GitLab CI"
git remote add origin https://gitlab.com/ВАШ_ЛОГИН/deadline-board.git
git push -u origin master
```

Имя ветки `master` важно: на него завязаны правила. Если Git спросит пароль, введите вместо него Personal Access Token с правом `write_repository` (**Edit profile → Access tokens**).

Пайплайн появится в **Build → Pipelines**. Если вместо него ошибка, откройте **Build → Pipeline editor → Validate**: там видна причина.

## 5. Пройти путь фичи

Этот шаг показывает unit-тесты, деплой на dev и виджет Code Quality.

```bash
git switch -c feature/greeting
```

Измените в `src/page.ts` заголовок `<h1>Доска дедлайнов</h1>` на `<h1>Мои дедлайны</h1>`. Перед функцией `renderPage` добавьте строку:

```ts
// TODO: вынести стили страницы в отдельный файл
```

Линтер считает `TODO` предупреждением. Оно не роняет пайплайн, но появится в виджете.

```bash
git add src/page.ts
git commit -m "feat: новый заголовок страницы"
git push -u origin feature/greeting
```

Откройте ссылку на создание merge request из вывода команды. Дождитесь пайплайна: на странице появятся блоки с тестами и Code Quality. Сделайте снимок, затем нажмите **Merge**.

Чтобы увидеть проверку имени ветки, отправьте любой коммит в ветку `test123`: джоба `branch-name` упадёт.

## 6. Уведомления в Telegram

1. Напишите `@BotFather` команду `/newbot` и сохраните токен.
2. Отправьте своему боту любое сообщение.
3. Откройте `https://api.telegram.org/botТОКЕН/getUpdates` и найдите число в `"chat":{"id":...}`.
4. В проекте откройте **Settings → CI/CD → Variables** и добавьте две переменные:

| Ключ | Значение | Настройки |
| --- | --- | --- |
| `TELEGRAM_BOT_TOKEN` | токен бота | **Masked and hidden**, без **Protect variable** |
| `TELEGRAM_CHAT_ID` | число из шага 3 | без **Protect variable** |

Защищённые переменные видны только на защищённых ветках, поэтому на `feature/*` уведомления с ними не придут.

Если раннер стоит на своей машине и `api.telegram.org` с неё недоступен, джоба уведомления станет жёлтой. Тогда укажите адрес своего прокси для Bot API в `TELEGRAM_API_URL`. Другой вариант — любой webhook, который принимает JSON `{"text": "..."}`, например Mattermost: его адрес задаёт `NOTIFY_WEBHOOK_URL`.

## 7. Запуск по расписанию

1. Откройте **Build → Pipeline schedules → New schedule**.
2. Описание: «Проверка зависимостей». Интервал: `0 3 * * *`. Ветка: `master`.
3. Сохраните и сразу запустите кнопкой со стрелкой, чтобы не ждать ночи.

## 8. Реальный деплой на виртуальную машину

Нужен раннер на машине. Если на шаге 2 вы выбрали вариант А, сначала выполните из варианта Б установку и запуск службы, без регистрации.

Зарегистрируйте второй раннер, который выполняет команды прямо на машине:

1. **Settings → CI/CD → Runners → New project runner**.
2. Тег: `vm-deploy`. Галочку **Run untagged jobs** не ставьте.
3. На машине:

```bash
sudo gitlab-runner register --non-interactive \
  --url https://gitlab.com \
  --token ТОКЕН \
  --executor shell
```

Проверьте, что пользователь раннера видит Docker и Compose:

```bash
sudo -u gitlab-runner docker compose version
```

Добавьте в **Settings → CI/CD → Variables** переменную `DEPLOY_ENABLED` со значением `true`, без **Protect variable**.

Чтобы открыть приложение с основного компьютера, пробросьте порты. В VirtualBox: **Настройки → Сеть → Дополнительно → Проброс портов**, порты хоста и гостя `8081`, `8082`, `8083`. Контуры будут доступны по адресам `http://localhost:8081` и дальше. Если у машины свой IP-адрес, задайте его в переменной `DEPLOY_HOST`.

Запустите пайплайн на `master`: **Build → Pipelines → New pipeline**. Джоба `deploy: [test, 8082]` развернёт приложение на контуре test.

## 9. Релиз

```bash
git switch master
git pull
git tag v1.0.0
git push origin v1.0.0
```

Релиз появится в **Deploy → Releases**. Для выкладки на prod нажмите кнопку запуска у джобы `deploy: [prod, 8083]` или `deploy:stub: [prod, 8083]` в пайплайне тега.

## 10. Документация

Сайт публикует джоба `pages`. Адрес указан в **Deploy → Pages**. Если сайт просит войти в аккаунт, откройте **Settings → General → Visibility** и для **Pages** выберите **Everyone**.

## 11. SonarQube Cloud, по желанию

Войдите на [sonarcloud.io](https://sonarcloud.io) через GitLab, импортируйте проект и отключите в нём **Automatic Analysis**. Добавьте в GitLab переменные `SONAR_TOKEN`, `SONAR_PROJECT_KEY` и `SONAR_ORGANIZATION`.
