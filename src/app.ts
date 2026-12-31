import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { renderPage } from './page.js';
import { DeadlineStore, statusOf, ValidationError } from './store.js';

export interface AppInfo {
  version: string;
  commit: string;
  environment: string;
}

const MAX_BODY_BYTES = 10_000;

function sendJson(res: ServerResponse, code: number, body: unknown): void {
  res.writeHead(code, { 'content-type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(body));
}

async function readJson(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req as AsyncIterable<Buffer>) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) throw new ValidationError('Слишком большой запрос');
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw new ValidationError('Тело запроса должно быть корректным JSON');
  }
}

export function createApp(
  store: DeadlineStore,
  info: AppInfo,
  today: () => string = () => new Date().toISOString().slice(0, 10),
): Server {
  async function handleCollection(req: IncomingMessage, res: ServerResponse): Promise<void> {
    if (req.method === 'GET') {
      const now = today();
      const items = store.list().map((item) => ({ ...item, status: statusOf(item, now) }));
      return sendJson(res, 200, items);
    }
    if (req.method === 'POST') return sendJson(res, 201, store.add(await readJson(req)));
    return sendJson(res, 405, { error: 'Метод не поддерживается' });
  }

  async function handleItem(req: IncomingMessage, res: ServerResponse, id: string): Promise<void> {
    if (req.method === 'PATCH') {
      const body = (await readJson(req)) as { done?: unknown } | null;
      const item = store.setDone(id, body?.done);
      return item ? sendJson(res, 200, item) : sendJson(res, 404, { error: 'Не найдено' });
    }
    if (req.method === 'DELETE') {
      if (!store.remove(id)) return sendJson(res, 404, { error: 'Не найдено' });
      res.writeHead(204).end();
      return;
    }
    return sendJson(res, 405, { error: 'Метод не поддерживается' });
  }

  async function route(req: IncomingMessage, res: ServerResponse): Promise<void> {
    const path = (req.url ?? '/').split('?')[0] ?? '/';
    if (path === '/health') return sendJson(res, 200, { status: 'ok' });
    if (path === '/version') return sendJson(res, 200, info);
    if (path === '/api/deadlines') return handleCollection(req, res);

    const id = /^\/api\/deadlines\/([\w-]+)$/.exec(path)?.[1];
    if (id) return handleItem(req, res, id);

    if (path === '/' && req.method === 'GET') {
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      res.end(renderPage(info));
      return;
    }
    return sendJson(res, 404, { error: 'Не найдено' });
  }

  return createServer((req, res) => {
    route(req, res).catch((error: unknown) => {
      if (error instanceof ValidationError) return sendJson(res, 400, { error: error.message });
      console.error(error);
      return sendJson(res, 500, { error: 'Внутренняя ошибка' });
    });
  });
}
