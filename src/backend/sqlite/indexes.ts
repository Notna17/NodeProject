import { databasePath } from './config';
import { createIndexes } from './index';

const path = databasePath();
createIndexes(path);
console.log(`Індекси створено: ${path}`);
