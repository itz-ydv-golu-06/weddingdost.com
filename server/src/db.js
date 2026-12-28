/* Database: opens the SQLite file with the built-in node:sqlite module, runs the schema and seeds vendors once. */
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { config, SERVER_DIR } from './config.js';
import { seedVendors } from './seed-data.js';

let db = null;

export function getDb() {
  if (db) return db;
  if (config.databasePath !== ':memory:') fs.mkdirSync(path.dirname(config.databasePath), { recursive: true });
  db = new DatabaseSync(config.databasePath);
  db.exec('PRAGMA journal_mode = WAL');
  db.exec('PRAGMA foreign_keys = ON');
  db.exec('PRAGMA busy_timeout = 3000');
  db.exec(fs.readFileSync(path.join(SERVER_DIR, 'src', 'schema.sql'), 'utf8'));

  const insert = db.prepare(
    'insert or ignore into vendors (slug, name, category, city, price, unit, rating_avg, review_count) values (?, ?, ?, ?, ?, ?, ?, ?)'
  );
  for (const v of seedVendors) {
    insert.run(v.slug, v.name, v.category, v.city, v.price, v.unit, v.rating, v.reviews);
  }
  return db;
}

export function closeDb() {
  if (db) {
    db.close();
    db = null;
  }
}
