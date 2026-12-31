---
sidebar_position: 2
title: API
---

# API

Запросы и ответы передаются в JSON. При ошибке сервер возвращает объект `{"error": "описание"}`.

| Метод и путь | Действие | Коды ответа |
| --- | --- | --- |
| `GET /api/deadlines` | Список: сначала невыполненные, по дате | 200 |
| `POST /api/deadlines` | Добавить дедлайн | 201, 400 |
| `PATCH /api/deadlines/:id` | Отметить выполненным или вернуть | 200, 400, 404 |
| `DELETE /api/deadlines/:id` | Удалить | 204, 404 |
| `GET /health` | Проверка состояния, её использует Docker | 200 |
| `GET /version` | Версия, коммит и контур, их проверяет деплой | 200 |

## Пример

```bash
curl -X POST http://localhost:3000/api/deadlines \
  -d '{"title": "Отчёт по CI/CD", "subject": "DevOps", "due": "2027-01-20"}'
```

```json
{
  "id": "0b6c0b0e-8f0f-4a57-9f0c-0d6f5b6a7c11",
  "title": "Отчёт по CI/CD",
  "subject": "DevOps",
  "due": "2027-01-20",
  "done": false
}
```

В списке у каждого дедлайна есть поле `status`:

- `overdue`: срок прошёл;
- `soon`: осталось не больше трёх дней;
- `ok`: осталось больше трёх дней;
- `done`: сдано.
