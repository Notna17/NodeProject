import { createServer } from './backend/api-server';
import { databasePath } from './backend/sqlite/config';
import { openStore } from './backend/sqlite';

const store = openStore(databasePath());
const app = createServer(store);
app.addHook('onClose', async () => store.close());
app
  .listen({ host: '127.0.0.1', port: Number(process.env.PORT || 0) })
  .then((address) => {
    app.log.info(`DailyHabit: ${address}`);
  })
  .catch((error: unknown) => {
    app.log.error(error);
    process.exitCode = 1;
  });
