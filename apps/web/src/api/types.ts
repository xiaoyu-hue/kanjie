// Copyright (C) 2026 xiaoyu-hue
// SPDX-License-Identifier: GPL-3.0-or-later
// 完整许可见项目根目录 LICENSE。

/** 前后端 API 契约类型（对应 docs/05-API接口设计.md）。 */

export interface ApiEnvelope<T> {
  code: number;
  message: string;
  data: T;
}

/** 展示层统一的数据模型。由后端原始数据映射而来，供卡片/货架/详情/播放器共用。 */
export interface MediaItem {
  /** 后端数值 id 的字符串形式，作为 React key */
  id: string;
  /** 后端数值 id，用于详情/进度/流请求 */
  mediaId: number;
  title: string;
  /** 主分类名（电影/电视剧/国漫…），由后端 categories 或 type 映射 */
  category: string;
  year: number;
  /** 0–1，仅继续观看 / 续播使用 */
  progress?: number;
  /** 集数文案，如「第 3 集」 */
  episode?: string;
  /** 当前集 id（续播/播放用） */
  episodeId?: number;
  /** 追更提示 */
  updateText?: string;
  /** 观看时间文案（我的·历史） */
  watchDate?: string;
  /** 封面底色（无海报时用稳定色块） */
  tone: string;
  /** 简介 */
  description?: string;
  /** 影片类型 movie/series/... */
  type?: string;
  /** 详情里的集数列表 */
  episodes?: EpisodeItem[];
}

export interface EpisodeItem {
  id: number;
  season: number;
  episodeNo: number;
  title: string | null;
  duration: number | null;
  sizeBytes: number | null;
}

export interface CategoryNode {
  id: number;
  name: string;
  parentId: number | null;
  children: CategoryNode[];
}

export interface HomeRows {
  continueWatching: ProgressRow[];
  recentlyAdded: RawMedia[];
  shelves: Array<{ title: string; items: RawMedia[] }>;
}

export interface RawMedia {
  id: number;
  title: string;
  type: string;
  year: number | null;
  poster_path: string | null;
  created_at: number;
}

export interface ProgressRow {
  episode_id: number;
  position_sec: number;
  duration_sec: number | null;
  updated_at: number;
  media_id: number;
  title: string;
  season: number;
  episode_no: number;
}

export interface MediaDetail extends RawMedia {
  description: string | null;
  rating: number | null;
  episodes: Array<{
    id: number;
    season: number;
    episode_no: number;
    title: string | null;
    duration: number | null;
    size_bytes: number | null;
  }>;
  categories: Array<{ id: number; name: string }>;
}

export interface Settings {
  theme: 'system' | 'light' | 'dark';
  accent: 'amber' | 'crimson';
  mediaRoot: string;
}

/** 低饱和中性色，避开 violet/lavender 区间（反 AI 味硬规则）。 */
const TONES = [
  'oklch(0.42 0.045 220)',
  'oklch(0.38 0.05 30)',
  'oklch(0.44 0.04 150)',
  'oklch(0.40 0.05 20)',
  'oklch(0.45 0.04 80)',
  'oklch(0.36 0.05 190)',
];

/** 按 id 稳定生成封面底色，保证同一部作品每次颜色一致。 */
export function toneFor(id: number): string {
  return TONES[Math.abs(id) % TONES.length]!;
}

const TYPE_LABEL: Record<string, string> = {
  movie: '电影',
  series: '电视剧',
  variety: '综艺',
  manju: '漫剧',
  guoman: '国漫',
  riman: '日漫',
};

export function typeLabel(type: string): string {
  return TYPE_LABEL[type] ?? type;
}

/** 后端影片 → 展示模型 */
export function toMediaItem(raw: RawMedia, category?: string): MediaItem {
  return {
    id: String(raw.id),
    mediaId: raw.id,
    title: raw.title,
    category: category ?? typeLabel(raw.type),
    year: raw.year ?? 0,
    tone: toneFor(raw.id),
    description: undefined,
    type: raw.type,
  };
}

/** 续播进度 → 展示模型（带进度与当前集） */
export function progressToItem(row: ProgressRow): MediaItem {
  const ratio = row.duration_sec && row.duration_sec > 0
    ? Math.min(1, row.position_sec / row.duration_sec)
    : 0;
  return {
    id: `p-${row.episode_id}`,
    mediaId: row.media_id,
    title: row.title,
    category: '',
    year: 0,
    progress: ratio,
    episode: `第 ${row.episode_no} 集`,
    episodeId: row.episode_id,
    tone: toneFor(row.media_id),
    updateText: undefined,
    watchDate: formatWhen(row.updated_at),
  };
}

/** 详情 → 展示模型（带集数列表） */
export function detailToItem(detail: MediaDetail): MediaItem {
  const category = detail.categories[0]?.name ?? typeLabel(detail.type);
  return {
    id: String(detail.id),
    mediaId: detail.id,
    title: detail.title,
    category,
    year: detail.year ?? 0,
    tone: toneFor(detail.id),
    description: detail.description ?? '',
    type: detail.type,
    episodes: detail.episodes.map((e) => ({
      id: e.id,
      season: e.season,
      episodeNo: e.episode_no,
      title: e.title,
      duration: e.duration,
      sizeBytes: e.size_bytes,
    })),
  };
}

function formatWhen(unix: number): string {
  const diff = Math.floor(Date.now() / 1000) - unix;
  if (diff < 60) return '刚刚';
  if (diff < 3600) return `${Math.floor(diff / 60)} 分钟前`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} 小时前`;
  if (diff < 604800) return `${Math.floor(diff / 86400)} 天前`;
  return new Date(unix * 1000).toLocaleDateString('zh-CN');
}
