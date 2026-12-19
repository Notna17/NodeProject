import { createServer } from './backend/api-server';
import { databasePath } from './backend/sqlite/config';
import { createIndexes, initializeDatabase, migrateDatabase, openStore } from './backend/sqlite';

const path = databasePath();
initializeDatabase(path);
migrateDatabase(path);
createIndexes(path);
const store = openStore(path);
const app = createServer(store);
app.addHook('onClose', async () => store.close());
app
  .listen({
    host: process.env.RENDER === 'true' ? '0.0.0.0' : '127.0.0.1',
    port: Number(process.env.PORT || 0),
  })
  .then((address) => {
    app.log.info(`DailyHabit: ${address}`);
  })
  .catch((error: unknown) => {
    app.log.error(error);
    process.exitCode = 1;
  });
