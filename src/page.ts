import type { AppInfo } from './app.js';

function escapeHtml(value: string): string {
  const entities: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  };
  return value.replace(/[&<>"']/g, (char) => entities[char] ?? char);
}

// TODO: вынести стили страницы в отдельный файл
export function renderPage(info: AppInfo): string {
  return `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Доска дедлайнов</title>
<style>
  :root { color-scheme: light dark; --line: #8885; --accent: #2f6f5e; }
  * { box-sizing: border-box; }
  body { font: 16px/1.5 system-ui, sans-serif; max-width: 720px; margin: 0 auto; padding: 32px 16px; }
  h1 { font-size: 28px; margin: 0 0 20px; }
  form { display: grid; grid-template-columns: 2fr 1fr auto auto; gap: 8px; margin-bottom: 8px; }
  input, button { font: inherit; padding: 8px 10px; border: 1px solid var(--line); border-radius: 6px; min-width: 0; }
  button { cursor: pointer; }
  form button { background: var(--accent); border-color: var(--accent); color: #fff; }
  ul { list-style: none; padding: 0; margin: 16px 0; }
  li { display: flex; gap: 12px; align-items: center; padding: 12px 0; border-bottom: 1px solid var(--line); }
  li div { flex: 1; min-width: 0; overflow-wrap: anywhere; }
  small { opacity: .75; display: block; }
  .overdue small { color: #d0453b; opacity: 1; }
  .soon small { color: #b07400; opacity: 1; }
  .done span { text-decoration: line-through; opacity: .6; }
  #error { color: #d0453b; min-height: 24px; margin: 0; }
  footer { font-size: 14px; opacity: .75; }
  @media (max-width: 560px) { form { grid-template-columns: 1fr; } }
</style>
</head>
<body>
<h1>Мои дедлайны</h1>
<form id="form">
  <input name="title" placeholder="Что сдать" aria-label="Что сдать" required maxlength="200">
  <input name="subject" placeholder="Предмет" aria-label="Предмет" maxlength="100">
  <input name="due" type="date" aria-label="Дата сдачи" required>
  <button>Добавить</button>
</form>
<p id="error" role="alert"></p>
<ul id="list"></ul>
<footer>Контур: ${escapeHtml(info.environment)}. Версия: ${escapeHtml(info.version)}. Коммит: ${escapeHtml(info.commit)}</footer>
<script>
  const list = document.getElementById('list');
  const form = document.getElementById('form');
  const error = document.getElementById('error');
  const labels = { overdue: 'просрочено', soon: 'скоро', ok: 'есть время', done: 'сдано' };

  async function api(path, method, body) {
    const response = await fetch('/api/deadlines' + path, {
      method, body: body && JSON.stringify(body), headers: { 'content-type': 'application/json' },
    });
    const data = response.status === 204 ? null : await response.json();
    if (!response.ok) throw new Error(data.error);
    return data;
  }

  function row(item) {
    const li = document.createElement('li');
    li.className = item.status;
    const check = document.createElement('input');
    check.type = 'checkbox';
    check.checked = item.done;
    check.setAttribute('aria-label', 'Сдано: ' + item.title);
    check.onchange = () => run(() => api('/' + item.id, 'PATCH', { done: check.checked }));
    const text = document.createElement('div');
    const title = document.createElement('span');
    title.textContent = item.title;
    const note = document.createElement('small');
    const date = item.due.split('-').reverse().join('.');
    note.textContent = [item.subject, date, labels[item.status]].filter(Boolean).join(', ');
    text.append(title, note);
    const remove = document.createElement('button');
    remove.textContent = 'Удалить';
    remove.onclick = () => run(() => api('/' + item.id, 'DELETE'));
    li.append(check, text, remove);
    return li;
  }

  async function run(action) {
    error.textContent = '';
    try {
      await action();
      const items = await api('', 'GET');
      list.replaceChildren(...items.map(row));
      if (!items.length) list.textContent = 'Пока пусто. Добавьте первый дедлайн.';
    } catch (e) {
      error.textContent = e.message;
    }
  }

  form.onsubmit = (event) => {
    event.preventDefault();
    run(async () => {
      await api('', 'POST', Object.fromEntries(new FormData(form)));
      form.reset();
    });
  };
  run(async () => {});
</script>
</body>
</html>`;
}
