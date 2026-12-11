// Copyright (C) 2026 xiaoyu-hue
// SPDX-License-Identifier: GPL-3.0-or-later
// 完整许可见项目根目录 LICENSE。

import {
  Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { useStats } from '@/api/hooks';
import { formatDuration } from '@/api/types';
import './stats.css';

/** 把「YYYY-MM-DD」转成「周X」或「M/D」，用于趋势图横轴。 */
function dayLabel(day: string, index: number, total: number): string {
  const [, m, d] = day.split('-');
  // 只给最后一天（今天）标「今天」，其余用 M/D，避免 7 个中文星期挤在一起
  if (index === total - 1) return '今天';
  return `${Number(m)}/${Number(d)}`;
}

/** 简短秒数，用于排行条右侧。 */
function shortDur(sec: number): string {
  if (sec >= 3600) return `${(sec / 3600).toFixed(1)}h`;
  if (sec >= 60) return `${Math.round(sec / 60)}m`;
  return `${sec}s`;
}

/** 观影统计：总量卡片 + 近 7 天趋势 + 作品排行。数据源为真实观看进度。 */
export function StatsPage(): React.ReactNode {
  const { data: stats, isLoading, isError } = useStats();

  if (isLoading) {
    return <div className="kj-stats"><p className="kj-page__subtitle">正在统计…</p></div>;
  }
  if (isError || !stats) {
    return <div className="kj-stats"><p className="kj-page__subtitle">统计加载失败，请稍后重试。</p></div>;
  }

  const hasData = stats.totalEpisodes > 0;
  const chartData = stats.daily.map((d, i) => ({
    label: dayLabel(d.day, i, stats.daily.length),
    minutes: Math.round((d.sec / 60) * 10) / 10,
    full: d.day,
  }));
  const maxTop = Math.max(1, ...stats.top.map((t) => t.sec));

  return (
    <div className="kj-stats">
      {!hasData && (
        <p className="kj-stats__empty">还没有观看记录。播放任意影片后，这里会显示你的观影数据。</p>
      )}

      <section className="kj-stats__cards" aria-label="观影总览">
        <div className="kj-stat-card">
          <span className="kj-stat-card__value">{formatDuration(stats.totalWatchedSec)}</span>
          <span className="kj-stat-card__label">累计观看</span>
        </div>
        <div className="kj-stat-card">
          <span className="kj-stat-card__value">{stats.totalEpisodes}</span>
          <span className="kj-stat-card__label">观看集数</span>
        </div>
        <div className="kj-stat-card">
          <span className="kj-stat-card__value">{stats.completedEpisodes}</span>
          <span className="kj-stat-card__label">已看完</span>
        </div>
        <div className="kj-stat-card">
          <span className="kj-stat-card__value">{stats.mediaCount}</span>
          <span className="kj-stat-card__label">涉及作品</span>
        </div>
      </section>

      <section className="kj-stats__section" aria-labelledby="kj-stats-trend">
        <h2 id="kj-stats-trend" className="kj-stats__h2">最近 7 天观看趋势</h2>
        <p className="kj-stats__hint">单位：分钟 · 按当天有观看活动的集数累计，趋势仅供参考</p>
        <div className="kj-stats__chart" role="img" aria-label="最近 7 天观看时长柱状图">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
              <CartesianGrid stroke="var(--kj-hairline)" vertical={false} />
              <XAxis dataKey="label" tick={{ fill: 'var(--kj-text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: 'var(--kj-text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
              <Tooltip
                cursor={{ fill: 'var(--kj-accent-soft)' }}
                contentStyle={{
                  background: 'var(--kj-surface)',
                  border: '1px solid var(--kj-hairline)',
                  borderRadius: 8,
                  color: 'var(--kj-text)',
                  fontSize: 12,
                }}
                formatter={(value: number) => [`${value} 分钟`, '观看时长']}
                labelFormatter={(_label, payload) => payload?.[0]?.payload?.full ?? ''}
              />
              <Bar dataKey="minutes" radius={[6, 6, 0, 0]} maxBarSize={36}>
                {chartData.map((entry, i) => (
                  <Cell key={entry.full} fill={i === chartData.length - 1 ? 'var(--kj-accent)' : 'var(--kj-accent-soft)'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {stats.top.length > 0 && (
        <section className="kj-stats__section" aria-labelledby="kj-stats-top">
          <h2 id="kj-stats-top" className="kj-stats__h2">作品观看排行</h2>
          <ul className="kj-stats__rank">
            {stats.top.map((t, i) => (
              <li className="kj-rank-row" key={t.media_id}>
                <span className="kj-rank-row__no">{i + 1}</span>
                <div className="kj-rank-row__body">
                  <span className="kj-rank-row__title">{t.title}</span>
                  <span className="kj-rank-row__track" aria-hidden="true">
                    <span className="kj-rank-row__fill" style={{ width: `${(t.sec / maxTop) * 100}%` }} />
                  </span>
                </div>
                <span className="kj-rank-row__sec">{shortDur(t.sec)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
