---
sidebar_position: 6
title: Настройка с нуля
---

# Настройка с нуля

Инструкция ведёт от пустого репозитория до релиза с документацией. Шаги 1–5 обязательны, остальные добавляют отдельные возможности.

## 1. Создать репозиторий

1. Откройте [github.com/new](https://github.com/new).
2. Имя: `deadline-board`. Видимость: **Public**.
3. Не добавляйте README, `.gitignore` и лицензию: репозиторий должен быть пустым.

## 2. Подставить свой логин

Откройте `README.md` и `REPORT.md` и замените `ВАШ_ЛОГИН` на свой логин GitHub.

## 3. Отправить код

В папке проекта:

```bash
git init -b master
git add .
git commit -m "feat: доска дедлайнов и пайплайн GitHub Actions"
git remote add origin https://github.com/ВАШ_ЛОГИН/deadline-board.git
git push -u origin master
```

Имя ветки `master` важно: на него завязаны правила. Запуски появятся на вкладке **Actions**.

## 4. Включить Pages

1. Откройте **Settings → Pages**.
2. В поле **Source** выберите **GitHub Actions**.
3. Первый запуск «Документация» упал, потому что Pages были выключены. Откройте его в **Actions** и нажмите **Re-run all jobs**.

Сайт появится по адресу `https://ВАШ_ЛОГИН.github.io/deadline-board/`.

## 5. Пройти путь фичи и выпустить релиз

Этот шаг показывает unit-тесты, деплой на dev и замечания в pull request.

```bash
git switch -c feature/greeting
```

Измените в `src/page.ts` заголовок `<h1>Доска дедлайнов</h1>` на `<h1>Мои дедлайны</h1>`. Перед функцией `renderPage` добавьте строку:

```ts
// TODO: вынести стили страницы в отдельный файл
```

Линтер считает `TODO` предупреждением. Оно не роняет пайплайн, но появится в pull request.

```bash
git add src/page.ts
git commit -m "feat: новый заголовок страницы"
git push -u origin feature/greeting
```

Откройте репозиторий на GitHub, нажмите **Compare & pull request**, затем **Create pull request**. Дождитесь проверок, сделайте снимок и нажмите **Merge pull request**.

Затем выпустите релиз:

```bash
git switch master
git pull
git tag v1.0.0
git push origin v1.0.0
```

Релиз с заметками появится в разделе **Releases**.

Чтобы увидеть проверку имени ветки, отправьте любой коммит в ветку `test123`: джоба `branch-name` упадёт.

## 6. Уведомления в Telegram

1. Напишите `@BotFather` команду `/newbot` и сохраните токен.
2. Отправьте своему боту любое сообщение.
3. Откройте `https://api.telegram.org/botТОКЕН/getUpdates` и найдите число в `"chat":{"id":...}`.
4. В репозитории откройте **Settings → Secrets and variables → Actions**. На вкладке **Secrets** добавьте `TELEGRAM_BOT_TOKEN` и `TELEGRAM_CHAT_ID`.

Следующий запуск пришлёт сообщение. Вместо Telegram подойдёт любой webhook, который принимает JSON `{"text": "..."}`, например Mattermost: его адрес задаёт секрет `NOTIFY_WEBHOOK_URL`.

## 7. Запуск по расписанию

Настраивать ничего не нужно: расписание записано в `nightly.yml`. Чтобы не ждать ночи, откройте **Actions → Проверка по расписанию** и нажмите **Run workflow**.

## 8. Реальный деплой на виртуальную машину

Нужна машина с Linux и Docker. Белый IP-адрес не требуется.

:::warning
Репозиторий публичный, а раннер выполняет код из него на вашей машине. Сначала откройте **Settings → Actions → General** и в блоке про запуски от внешних участников выберите **Require approval for all external contributors**. Используйте учебную машину без ценных данных, не одобряйте чужие запуски и удалите раннер после проверки работы.
:::

1. Откройте **Settings → Actions → Runners → New self-hosted runner** и выберите **Linux**, **x64**.
2. Выполните на машине команды с этой страницы под обычным пользователем, не под root. В конец команды `./config.sh` добавьте метку:

```bash
./config.sh --url https://github.com/ВАШ_ЛОГИН/deadline-board --token ТОКЕН --labels vm-deploy
```

3. На все вопросы отвечайте клавишей Enter.
4. Дайте пользователю доступ к Docker и установите раннер как службу:

```bash
sudo usermod -aG docker $USER
sudo ./svc.sh install $USER
sudo ./svc.sh start
```

5. В **Settings → Secrets and variables → Actions** на вкладке **Variables** добавьте `DEPLOY_ENABLED` со значением `true`.
6. Откройте **Actions → CI → Run workflow** и запустите пайплайн на `master`. Приложение развернётся на контуре test.

Чтобы открыть приложение с основного компьютера, пробросьте порты. В VirtualBox: **Настройки → Сеть → Дополнительно → Проброс портов**, порты хоста и гостя `8081`, `8082`, `8083`. Контур test будет доступен по адресу `http://localhost:8082`. Если у машины свой IP-адрес, задайте его в переменной `DEPLOY_HOST`.

Чтобы деплой на prod ждал одобрения, откройте **Settings → Environments**, создайте окружение `prod` и добавьте себя в **Required reviewers**.

## 9. SonarQube Cloud, по желанию

Войдите на [sonarcloud.io](https://sonarcloud.io) через GitHub, импортируйте репозиторий и отключите **Automatic Analysis**. В GitHub добавьте секрет `SONAR_TOKEN` и переменные `SONAR_PROJECT_KEY` и `SONAR_ORGANIZATION`.
