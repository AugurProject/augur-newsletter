import { Database } from 'bun:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { drizzle, type BunSQLiteDatabase } from 'drizzle-orm/bun-sqlite';
import { migrate } from 'drizzle-orm/bun-sqlite/migrator';
import { env } from '../env';
import * as schema from './schema';

export type DB = BunSQLiteDatabase<typeof schema>;

let instance: DB | undefined;

/** Opens a database, applies pending migrations and returns it. `:memory:` works for tests. */
export function openDb(path: string): DB {
  if (path !== ':memory:') mkdirSync(dirname(resolve(path)), { recursive: true });
  const sqlite = new Database(path, { create: true, strict: true });
  sqlite.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');
  const db = drizzle(sqlite, { schema });
  migrate(db, { migrationsFolder: resolve(process.env.MIGRATIONS_DIR ?? './drizzle') });
  return db;
}

/** The app's shared connection. The web server and the send worker each open their own. */
export function db(): DB {
  instance ??= openDb(env().DATABASE_PATH);
  return instance;
}

/** Tests inject an in-memory database. */
export function setDb(next: DB | undefined) {
  instance = next;
}
