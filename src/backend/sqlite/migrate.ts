import { databasePath } from './config';
import { migrateDatabase } from './index';

const path = databasePath();
migrateDatabase(path);
console.log(`Schema migrations виконано: ${path}`);
