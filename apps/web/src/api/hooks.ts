// Copyright (C) 2026 xiaoyu-hue
// SPDX-License-Identifier: GPL-3.0-or-later
// 完整许可见项目根目录 LICENSE。

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from './client';
import {
  toMediaItem, progressToItem, detailToItem, type MediaItem,
} from './types';

/** 首页货架：继续观看 + 最近添加 + 分类货架，全部映射为展示模型。 */
export function useHomeRows() {
  return useQuery({
    queryKey: ['home', 'rows'],
    queryFn: async () => {
      const rows = await api.getHomeRows();
      return {
        continueWatching: rows.continueWatching.map(progressToItem),
        recentlyAdded: rows.recentlyAdded.map((m) => toMediaItem(m)),
        shelves: rows.shelves.map((s) => ({
          title: s.title,
          items: s.items.map((m) => toMediaItem(m)),
        })),
      };
    },
  });
}

/** 分类树（资料库筛选抽屉用） */
export function useCategories() {
  return useQuery({ queryKey: ['categories'], queryFn: api.getCategories });
}

/** 全量影片（资料库 / 搜索用），一次取足够多，本地筛选 */
export function useMediaList() {
  return useQuery({
    queryKey: ['media', 'all'],
    queryFn: async () => {
      const res = await api.getMedia({ pageSize: 100 });
      return res.items.map((m) => toMediaItem(m));
    },
  });
}

/** 影片详情（含集数） */
export function useMediaDetail(id: number | undefined) {
  return useQuery({
    queryKey: ['media', id],
    queryFn: () => api.getMediaDetail(id!),
    enabled: id !== undefined && id > 0,
  });
}

/** 续播列表（追剧 / 我的·历史用） */
export function useProgress() {
  return useQuery({
    queryKey: ['progress'],
    queryFn: async () => (await api.getProgress()).map(progressToItem),
  });
}

/** 单集进度（播放器续播定位用） */
export function useEpisodeProgress(episodeId: number | undefined) {
  return useQuery({
    queryKey: ['progress', episodeId],
    queryFn: () => api.getEpisodeProgress(episodeId!),
    enabled: episodeId !== undefined && episodeId > 0,
  });
}

/** 上报进度，成功后让续播缓存失效 */
export function useReportProgress() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      episodeId,
      positionSec,
      durationSec,
      completed,
    }: {
      episodeId: number;
      positionSec: number;
      durationSec?: number;
      completed?: boolean;
    }) => api.reportProgress(episodeId, { positionSec, durationSec, completed }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['progress'] });
      void qc.invalidateQueries({ queryKey: ['home', 'rows'] });
    },
  });
}

/** 打开详情时按需拉详情并映射（供卡片点击后用） */
export function useDetailAsItem(id: number | undefined): MediaItem | undefined {
  const { data } = useMediaDetail(id);
  return data ? detailToItem(data) : undefined;
}

export { detailToItem };
