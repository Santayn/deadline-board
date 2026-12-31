// Отправляет итог пайплайна в Telegram и/или в любой webhook, который принимает JSON {"text": "..."}.
import { buildMessage } from './lib/notify.js';

const env = process.env;

async function request(url, options) {
  const response = await fetch(url, { ...options, signal: AbortSignal.timeout(15_000) });
  if (!response.ok) throw new Error(`HTTP ${response.status}: ${await response.text()}`);
}

const post = (body) => ({
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
});

const results = JSON.parse(env.RESULTS);
const channels = [];

if (env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_CHAT_ID) {
  const base = env.TELEGRAM_API_URL || 'https://api.telegram.org';
  const body = {
    chat_id: env.TELEGRAM_CHAT_ID,
    text: buildMessage(env, results, 'telegram'),
    parse_mode: 'MarkdownV2',
    link_preview_options: { is_disabled: true },
  };
  channels.push([
    'Telegram',
    () => request(`${base}/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, post(body)),
  ]);
}
if (env.NOTIFY_WEBHOOK_URL) {
  const body = { text: buildMessage(env, results, 'webhook') };
  channels.push(['Webhook', () => request(env.NOTIFY_WEBHOOK_URL, post(body))]);
}

if (channels.length === 0) console.log('Каналы уведомлений не настроены');

for (const [name, send] of channels) {
  try {
    await send();
    console.log(`${name}: отправлено`);
  } catch (error) {
    // Адрес запроса содержит токен, поэтому в лог попадает только текст ошибки.
    console.error(`${name}: ${error.message} ${error.cause?.code ?? ''}`);
    process.exitCode = 1;
  }
}
