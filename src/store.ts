import { randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

export interface Deadline {
  id: string;
  title: string;
  subject: string;
  /** Дата сдачи в формате YYYY-MM-DD. */
  due: string;
  done: boolean;
}

export type Status = 'done' | 'overdue' | 'soon' | 'ok';

export class ValidationError extends Error {}

const DAY_MS = 24 * 60 * 60 * 1000;
const SOON_DAYS = 3;

function isRealDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = Date.parse(`${value}T00:00:00Z`);
  return !Number.isNaN(time) && new Date(time).toISOString().startsWith(value);
}

export function statusOf(item: Pick<Deadline, 'due' | 'done'>, today: string): Status {
  if (item.done) return 'done';
  const daysLeft = (Date.parse(item.due) - Date.parse(today)) / DAY_MS;
  if (daysLeft < 0) return 'overdue';
  return daysLeft <= SOON_DAYS ? 'soon' : 'ok';
}

/** Хранит дедлайны в памяти и, если передан путь, сохраняет их в JSON-файл. */
export class DeadlineStore {
  private readonly items = new Map<string, Deadline>();

  constructor(private readonly file?: string) {
    if (file && existsSync(file)) {
      const saved = JSON.parse(readFileSync(file, 'utf8')) as Deadline[];
      for (const item of saved) this.items.set(item.id, item);
    }
  }

  /** Невыполненные идут первыми, внутри групп сортировка по дате. */
  list(): Deadline[] {
    return [...this.items.values()].sort(
      (a, b) => Number(a.done) - Number(b.done) || a.due.localeCompare(b.due),
    );
  }

  add(input: unknown): Deadline {
    const { title, subject, due } = (input ?? {}) as Record<string, unknown>;
    if (typeof title !== 'string' || title.trim() === '') {
      throw new ValidationError('Поле title обязательно');
    }
    if (typeof due !== 'string' || !isRealDate(due)) {
      throw new ValidationError('Поле due должно быть датой в формате YYYY-MM-DD');
    }
    const item: Deadline = {
      id: randomUUID(),
      title: title.trim().slice(0, 200),
      subject: typeof subject === 'string' ? subject.trim().slice(0, 100) : '',
      due,
      done: false,
    };
    this.items.set(item.id, item);
    this.save();
    return item;
  }

  setDone(id: string, done: unknown): Deadline | undefined {
    if (typeof done !== 'boolean')
      throw new ValidationError('Поле done должно быть true или false');
    const item = this.items.get(id);
    if (!item) return undefined;
    item.done = done;
    this.save();
    return item;
  }

  remove(id: string): boolean {
    const removed = this.items.delete(id);
    if (removed) this.save();
    return removed;
  }

  private save(): void {
    if (!this.file) return;
    mkdirSync(dirname(this.file), { recursive: true });
    const temporary = `${this.file}.tmp`;
    writeFileSync(temporary, JSON.stringify(this.list(), null, 2));
    renameSync(temporary, this.file);
  }
}
