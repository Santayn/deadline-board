import { createApp } from './app.js';
import { DeadlineStore } from './store.js';

const port = Number(process.env['PORT'] ?? 3000);

const server = createApp(new DeadlineStore(process.env['DATA_FILE']), {
  version: process.env['APP_VERSION'] ?? 'dev',
  commit: (process.env['APP_COMMIT'] ?? 'local').slice(0, 8),
  environment: process.env['APP_ENV'] ?? 'local',
});

server.listen(port, () => console.log(`Приложение запущено: http://localhost:${port}`));

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    server.close(() => process.exit(0));
    server.closeAllConnections();
  });
}
