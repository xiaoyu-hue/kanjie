// Copyright (C) 2026 xiaoyu-hue
// SPDX-License-Identifier: GPL-3.0-or-later
// 完整许可见项目根目录 LICENSE。

import type { FastifyInstance } from 'fastify';
import { getDb } from '../db/index.js';
import { ok } from '../middleware/error.js';

interface DailyRow {
  day: string;
  sec: number;
}

interface TopRow {
  media_id: number;
  title: string;
  sec: number;
  episodes: number;
}

/**
 * 观影统计接口（V3）。数据源为 watch_progress（观看进度表）。
 *
 * 说明：watch_progress 以集为单位做 UPSERT，只保存当前状态，不保存每日增量。
 * 因此「最近 7 天趋势」按每条记录的 updated_at 归到当天、累加其 position_sec，
 * 反映的是"当天有观看活动的集数当前累计观看秒数"，是趋势近似，不是精确增量。
 * 总量指标（总时长/集数/作品数）是精确值。
 */
export async function registerStatsRoutes(app: FastifyInstance): Promise<void> {
  const db = getDb();

  app.get('/api/v1/stats', async () => {
    const totals = db.prepare(
      `SELECT
         COALESCE(SUM(position_sec), 0) AS total_watched_sec,
         COUNT(*) AS total_episodes,
         COALESCE(SUM(CASE WHEN completed = 1 THEN 1 ELSE 0 END), 0) AS completed_episodes,
         COUNT(DISTINCT e.media_id) AS media_count,
         MAX(updated_at) AS last_watched_at
       FROM watch_progress wp
       JOIN episode e ON e.id = wp.episode_id`,
    ).get() as {
      total_watched_sec: number;
      total_episodes: number;
      completed_episodes: number;
      media_count: number;
      last_watched_at: number | null;
    };

    // 最近 7 天（含今天）按天聚合，本地时区日期字符串
    const since = Math.floor(Date.now() / 1000) - 6 * 86400;
    const dailyRows = db.prepare(
      `SELECT date(wp.updated_at, 'unixepoch', 'localtime') AS day,
              SUM(wp.position_sec) AS sec
       FROM watch_progress wp
       WHERE wp.updated_at >= ?
       GROUP BY day ORDER BY day ASC`,
    ).all(since) as DailyRow[];

    // 近 7 天日期补全为连续序列，缺失日补 0，便于前端画图
    const dailyMap = new Map(dailyRows.map((r) => [r.day, r.sec]));
    const daily: DailyRow[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      daily.push({ day: key, sec: dailyMap.get(key) ?? 0 });
    }

    // 作品观看排行：按累计观看秒数倒序，取前 8
    const topRows = db.prepare(
      `SELECT m.id AS media_id, m.title,
              SUM(wp.position_sec) AS sec,
              COUNT(*) AS episodes
       FROM watch_progress wp
       JOIN episode e ON e.id = wp.episode_id
       JOIN media m ON m.id = e.media_id
       GROUP BY m.id ORDER BY sec DESC LIMIT 8`,
    ).all() as TopRow[];

    return ok({
      totalWatchedSec: totals.total_watched_sec,
      totalEpisodes: totals.total_episodes,
      completedEpisodes: totals.completed_episodes,
      mediaCount: totals.media_count,
      lastWatchedAt: totals.last_watched_at,
      daily,
      top: topRows,
    });
  });
}
