import { createDatabase } from './client';

const connection = createDatabase();

export const db = connection.db;
export const sqlite = connection.sqlite;
