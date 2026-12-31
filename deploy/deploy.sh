#!/usr/bin/env bash
# Разворачивает образ на этой машине. Если новая версия не запустилась, возвращает предыдущую.
set -euo pipefail

: "${IMAGE:?}" "${DEPLOY_ENV:?}" "${DEPLOY_PORT:?}" "${APP_VERSION:?}"
export IMAGE DEPLOY_ENV DEPLOY_PORT

compose() {
  docker compose --project-name "deadline-board-$DEPLOY_ENV" --file deploy/compose.yml "$@"
}

if [[ -n "${CI_REGISTRY_PASSWORD:-}" ]]; then
  # Отдельный каталог, чтобы временный токен джобы не остался на машине.
  DOCKER_CONFIG_TMP="$(mktemp -d)"
  trap 'rm -rf "$DOCKER_CONFIG_TMP"' EXIT
  echo "$CI_REGISTRY_PASSWORD" |
    docker --config "$DOCKER_CONFIG_TMP" login "$CI_REGISTRY" --username "$CI_REGISTRY_USER" --password-stdin
  docker --config "$DOCKER_CONFIG_TMP" pull "$IMAGE"
fi

container="$(compose ps --quiet app)"
previous=""
if [[ -n "$container" ]]; then
  previous="$(docker inspect --format '{{.Config.Image}}' "$container")"
fi

running_version_matches() {
  local response
  response="$(curl --fail --silent --max-time 5 "http://127.0.0.1:$DEPLOY_PORT/version")" || return 1
  [[ "$response" == *"\"version\":\"$APP_VERSION\""* ]]
}

echo "Контур $DEPLOY_ENV: ${previous:-пусто} -> $IMAGE"
if compose up --detach --wait --wait-timeout 60 && running_version_matches; then
  echo "Готово: версия $APP_VERSION отвечает на порту $DEPLOY_PORT"
  exit 0
fi

echo "Новая версия не запустилась, последние строки лога:" >&2
compose logs --tail 50 app >&2 || true
if [[ -n "$previous" && "$previous" != "$IMAGE" ]]; then
  echo "Возвращаем $previous" >&2
  IMAGE="$previous" compose up --detach --wait --wait-timeout 60
fi
exit 1
