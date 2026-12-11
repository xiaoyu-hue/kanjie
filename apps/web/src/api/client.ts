// Copyright (C) 2026 xiaoyu-hue
// SPDX-License-Identifier: GPL-3.0-or-later
// 完整许可见项目根目录 LICENSE。

import type { ApiEnvelope } from './types';

const BASE = '/api/v1';

/** API 客户端错误：携带后端业务码，供上层按需处理。 */
export class ApiClientError extends Error {
  constructor(
    public readonly code: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiClientError';
  }
}

/** 统一请求封装：解析 {code,message,data}，非 0 码抛错。 */
async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, {
      ...init,
      headers: init?.body ? { 'Content-Type': 'application/json', ...init.headers } : init?.headers,
    });
  } catch {
    throw new ApiClientError(50001, '无法连接到服务器');
  }
  let envelope: ApiEnvelope<T>;
  try {
    envelope = (await res.json()) as ApiEnvelope<T>;
  } catch {
    throw new ApiClientError(50001, '服务器响应异常');
  }
  if (envelope.code !== 0) throw new ApiClientError(envelope.code, envelope.message);
  return envelope.data;
}

function json(body: unknown): RequestInit {
  return { method: 'POST', body: JSON.stringify(body) };
}

export const api = {
  getHomeRows: () => request<import('./types').HomeRows>('/home/rows'),
  getCategories: () => request<import('./types').CategoryNode[]>('/categories'),
  getMedia: (params?: { type?: string; categoryId?: number; page?: number; pageSize?: number }) => {
    const q = new URLSearchParams();
    if (params?.type) q.set('type', params.type);
    if (params?.categoryId) q.set('categoryId', String(params.categoryId));
    if (params?.page) q.set('page', String(params.page));
    if (params?.pageSize) q.set('pageSize', String(params.pageSize));
    const qs = q.toString();
    return request<{ items: import('./types').RawMedia[]; total: number; page: number; pageSize: number }>(
      `/media${qs ? `?${qs}` : ''}`,
    );
  },
  search: (q: string, pageSize = 100) => {
    const qs = new URLSearchParams({ q, pageSize: String(pageSize) });
    return request<{ items: import('./types').RawMedia[]; total: number; page: number; pageSize: number }>(
      `/search?${qs}`,
    );
  },
  getMediaDetail: (id: number) => request<import('./types').MediaDetail>(`/media/${id}`),
  getProgress: () => request<import('./types').ProgressRow[]>('/progress'),
  // 收藏与历史（V2）
  getFavorites: (state?: import('./types').FavoriteState) =>
    request<import('./types').FavoriteRow[]>(`/favorites${state ? `?state=${state}` : ''}`),
  setFavorite: (mediaId: number, state: import('./types').FavoriteState) =>
    request<{ mediaId: number; state: string }>(`/favorites/${mediaId}`, {
      method: 'PUT', body: JSON.stringify({ state }),
    }),
  removeFavorite: (mediaId: number, state: import('./types').FavoriteState) =>
    request<{ mediaId: number; state: string }>(`/favorites/${mediaId}/${state}`, { method: 'DELETE' }),
  getStats: () => request<import('./types').WatchStats>('/stats'),
  getHistory: () => request<import('./types').HistoryRow[]>('/history'),
  deleteHistory: (episodeId: number) =>
    request<{ episodeId: number }>(`/history/${episodeId}`, { method: 'DELETE' }),
  clearHistory: () => request<{ deleted: number }>('/history', { method: 'DELETE' }),
  getEpisodeProgress: (episodeId: number) =>
    request<{ episode_id: number; position_sec: number; duration_sec: number | null; completed: number } | null>(
      `/progress/${episodeId}`,
    ),
  reportProgress: (episodeId: number, body: { positionSec: number; durationSec?: number; completed?: boolean }) =>
    request<{ episodeId: number }>(`/progress/${episodeId}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  // 外部源管理（V2）
  getSources: () => request<import('./types').Source[]>('/sources'),
  addSource: (body: { title: string; url: string; protocol: 'm3u8' | 'm3u' }) =>
    request<import('./types').Source>('/sources', { method: 'POST', body: JSON.stringify(body) }),
  deleteSource: (id: number) => request<{ id: number }>(`/sources/${id}`, { method: 'DELETE' }),
  getSourceStream: (id: number) =>
    request<{ id: number; url: string; protocol: string }>(`/stream/source/${id}`),
  getSettings: () => request<import('./types').Settings>('/settings'),
  saveSettings: (body: Partial<Pick<import('./types').Settings, 'theme' | 'accent'>>) =>
    request<import('./types').Settings>('/settings', { method: 'PUT', body: JSON.stringify(body) }),
  // 外挂字幕轨与内容
  getSubtitles: (episodeId: number) =>
    request<import('./types').SubtitleTrack[]>(`/subtitles/${episodeId}`),
  getSubtitlesContent: (subtitleId: number) =>
    request<import('./types').SubtitleContent>(`/subtitle/${subtitleId}/content`),
  // 片头跳过：按作品配置，单位秒，0 表示关闭
  getIntro: (mediaId: number) =>
    request<{ mediaId: number; introEndSec: number }>(`/media/${mediaId}/intro`),
  saveIntro: (mediaId: number, introEndSec: number) =>
    request<{ mediaId: number; introEndSec: number }>(`/media/${mediaId}/intro`, {
      method: 'PUT', body: JSON.stringify({ introEndSec }),
    }),
  // 按需补探测分辨率（历史集数）
  probeEpisode: (episodeId: number) =>
    request<{ width: number; height: number } | null>(`/episode/${episodeId}/probe`, json({})),
  scan: () => request<{ taskId: string }>('/library/scan', json({})),
  getScanTask: (taskId: string) =>
    request<import('./types').ScanTask>(`/library/scan/${taskId}`),
  streamEpisodeUrl: (episodeId: number) => `${BASE}/stream/episode/${episodeId}`,
};
