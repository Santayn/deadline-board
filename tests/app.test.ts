import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { DeadlineStore } from '../src/store.js';

const info = { version: '1.2.3', commit: 'abc12345', environment: '<test>' };
let server: Server;
let base: string;

beforeEach(async () => {
  server = createApp(new DeadlineStore(), info, () => '2026-03-10');
  await new Promise<void>((resolve) => server.listen(0, resolve));
  base = `http://localhost:${(server.address() as AddressInfo).port}`;
});
afterEach(() => new Promise((resolve) => server.close(resolve)));

const send = (path: string, method: string, body?: unknown) =>
  fetch(base + path, {
    method,
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });

describe('HTTP API', () => {
  it('отдаёт состояние и версию', async () => {
    expect(await (await fetch(`${base}/health`)).json()).toEqual({ status: 'ok' });
    expect(await (await fetch(`${base}/version`)).json()).toEqual(info);
  });

  it('создаёт, отмечает и удаляет дедлайн', async () => {
    const created = await send('/api/deadlines', 'POST', { title: 'Отчёт', due: '2026-03-12' });
    expect(created.status).toBe(201);
    const { id } = (await created.json()) as { id: string };

    const list = await (await fetch(`${base}/api/deadlines`)).json();
    expect(list).toMatchObject([{ id, title: 'Отчёт', status: 'soon' }]);

    const patched = await send(`/api/deadlines/${id}`, 'PATCH', { done: true });
    expect(await patched.json()).toMatchObject({ done: true });

    expect((await send(`/api/deadlines/${id}`, 'DELETE')).status).toBe(204);
    expect((await send(`/api/deadlines/${id}`, 'DELETE')).status).toBe(404);
  });

  it('возвращает понятные ошибки', async () => {
    expect((await send('/api/deadlines', 'POST', { title: '' })).status).toBe(400);
    expect((await fetch(`${base}/api/deadlines`, { method: 'POST', body: '{' })).status).toBe(400);
    expect((await send('/api/deadlines', 'POST', { title: 'x'.repeat(20_000) })).status).toBe(400);
    expect((await send('/api/deadlines', 'PUT')).status).toBe(405);
    expect((await send('/api/deadlines/nope', 'PATCH', { done: true })).status).toBe(404);
    expect((await send('/api/deadlines/nope', 'PATCH', null)).status).toBe(400);
    expect((await fetch(`${base}/nope`)).status).toBe(404);
  });

  it('экранирует значения на странице', async () => {
    const html = await (await fetch(base)).text();
    expect(html).toContain('Контур: &lt;test&gt;');
    expect(html).toContain('1.2.3');
  });
});
