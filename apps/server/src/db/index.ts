// Copyright (C) 2026 xiaoyu-hue
// SPDX-License-Identifier: GPL-3.0-or-later
// 完整许可见项目根目录 LICENSE。

import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';

type DB = Database.Database;

let instance: DB | null = null;

/** 打开连接并设置生产参数。进程内单例，避免多连接写锁竞争。 */
function open(dbPath: string): DB {
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  const db = new Database(dbPath);
  db.pragma('journal_mode = WAL');
  db.pragma('synchronous = NORMAL');
  db.pragma('foreign_keys = ON');
  db.pragma('busy_timeout = 5000');
  return db;
}

/** 按编号顺序应用未执行的迁移，每步在事务内执行并记录版本。 */
function migrate(db: DB, migrationsDir: string): void {
  db.exec(`CREATE TABLE IF NOT EXISTS schema_migration (
    version INTEGER PRIMARY KEY,
    applied_at INTEGER NOT NULL
  )`);

  const applied = new Set(
    (db.prepare('SELECT version FROM schema_migration').all() as Array<{ version: number }>).map(
      (r) => r.version,
    ),
  );

  const files = fs
    .readdirSync(migrationsDir)
    .filter((f) => /^\d+_.*\.sql$/.test(f))
    .sort();

  for (const file of files) {
    const version = Number(file.split('_')[0]);
    if (applied.has(version)) continue;
    const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
    const run = db.transaction(() => {
      db.exec(sql);
      db.prepare('INSERT INTO schema_migration (version, applied_at) VALUES (?, ?)').run(
        version,
        Math.floor(Date.now() / 1000),
      );
    });
    run();
  }
}

/** 初始化数据库（幂等）：打开连接并应用迁移。服务启动时调用一次。 */
export function initDatabase(dbPath: string, migrationsDir?: string): DB {
  if (instance) return instance;
  const db = open(dbPath);
  const dir = migrationsDir ?? path.resolve(import.meta.dirname, '../../db/migrations');
  migrate(db, dir);
  instance = db;
  return db;
}

/** 获取已初始化的连接。未初始化时抛错，避免静默创建到错误路径。 */
export function getDb(): DB {
  if (!instance) throw new Error('数据库未初始化：请先调用 initDatabase');
  return instance;
}

/** 仅供测试：关闭并清空单例。 */
export function closeDatabase(): void {
  instance?.close();
  instance = null;
}

export type { DB };
