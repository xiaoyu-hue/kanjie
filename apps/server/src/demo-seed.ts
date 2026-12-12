// Copyright (C) 2026 xiaoyu-hue
// SPDX-License-Identifier: GPL-3.0-or-later
// 完整许可见项目根目录 LICENSE。

import fs from 'node:fs';
import path from 'node:path';
import type { DB } from './db/index.js';

/**
 * 演示数据恢复：面向 Render 免费档等无持久文件系统的部署环境。
 * 这些平台每次重启/重新部署都会清空文件系统，导致 SQLite 与视频丢失。
 *
 * 策略（幂等，绝不覆盖用户数据）：
 * 1. data/media 为空时，从仓库自带的 demo/media 复制演示视频；
 * 2. media 表为空时，执行 demo/seed.sql 插入分类与演示条目。
 *
 * 本地开发时 data/ 已有数据，两步都会跳过，行为不受影响。
 * 演示素材为 Sintel（CC BY 3.0，© Blender Foundation），随仓库分发并已在 README 署名。
 */
export function restoreDemoData(db: DB, opts: {
  demoDir: string;
  mediaRoot: string;
  logger?: { info: (msg: string) => void; warn: (msg: string) => void };
}): void {
  const { demoDir, mediaRoot, logger } = opts;
  const log = logger ?? console;

  // 1) 恢复演示视频
  const demoMedia = path.join(demoDir, 'media');
  try {
    const current = fs.existsSync(mediaRoot) ? fs.readdirSync(mediaRoot) : [];
    if (current.length === 0 && fs.existsSync(demoMedia)) {
      fs.mkdirSync(mediaRoot, { recursive: true });
      fs.cpSync(demoMedia, mediaRoot, { recursive: true });
      log.info('[demo] 已恢复演示视频到 data/media');
    }
  } catch (error) {
    log.warn(`[demo] 恢复演示视频失败：${error instanceof Error ? error.message : String(error)}`);
  }

  // 2) 恢复演示数据库记录
  try {
    const row = db.prepare('SELECT COUNT(*) AS n FROM media').get() as { n: number };
    const seedFile = path.join(demoDir, 'seed.sql');
    if (row.n === 0 && fs.existsSync(seedFile)) {
      const sql = fs.readFileSync(seedFile, 'utf8');
      db.transaction(() => { db.exec(sql); })();
      log.info('[demo] 已写入演示数据（分类 + Sintel）');
    }
  } catch (error) {
    log.warn(`[demo] 恢复演示数据失败：${error instanceof Error ? error.message : String(error)}`);
  }
}
