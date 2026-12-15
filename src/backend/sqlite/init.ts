import { databasePath } from './config';
import { initializeDatabase } from './index';

const path = databasePath();
initializeDatabase(path);
console.log(`Файл БД створено або вже існує: ${path}`);
