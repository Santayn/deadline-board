import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { DeadlineStore, statusOf, ValidationError } from '../src/store.js';

describe('statusOf', () => {
  const today = '2026-03-10';

  it.each([
    ['2026-03-09', false, 'overdue'],
    ['2026-03-10', false, 'soon'],
    ['2026-03-13', false, 'soon'],
    ['2026-03-14', false, 'ok'],
    ['2026-03-09', true, 'done'],
  ])('due=%s done=%s даёт %s', (due, done, expected) => {
    expect(statusOf({ due, done }, today)).toBe(expected);
  });
});

describe('DeadlineStore', () => {
  const directories: string[] = [];
  afterEach(() => directories.splice(0).forEach((dir) => rmSync(dir, { recursive: true })));

  it('сортирует по дате и опускает выполненные вниз', () => {
    const store = new DeadlineStore();
    const first = store.add({ title: 'A', due: '2026-01-01' });
    store.add({ title: 'C', due: '2026-03-01' });
    store.add({ title: 'B', due: '2026-02-01' });
    store.setDone(first.id, true);
    expect(store.list().map((item) => item.title)).toEqual(['B', 'C', 'A']);
  });

  it.each([
    [undefined],
    [{ due: '2026-01-01' }],
    [{ title: '  ', due: '2026-01-01' }],
    [{ title: 'A', due: '01.02.2026' }],
    [{ title: 'A', due: '2026-02-30' }],
  ])('отклоняет некорректные данные %j', (input) => {
    expect(() => new DeadlineStore().add(input)).toThrow(ValidationError);
  });

  it('восстанавливает данные из файла', () => {
    const dir = mkdtempSync(join(tmpdir(), 'deadlines-'));
    directories.push(dir);
    const file = join(dir, 'nested', 'data.json');
    const item = new DeadlineStore(file).add({ title: 'Лаба', subject: 'Сети', due: '2026-05-01' });
    const restored = new DeadlineStore(file);
    expect(restored.list()).toEqual([item]);
    expect(restored.remove(item.id)).toBe(true);
    expect(new DeadlineStore(file).list()).toEqual([]);
  });
});
