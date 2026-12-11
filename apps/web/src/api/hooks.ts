// Copyright (C) 2026 xiaoyu-hue
// SPDX-License-Identifier: GPL-3.0-or-later
// 完整许可见项目根目录 LICENSE。

import { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from './client';
import {
  toMediaItem, progressToItem, detailToItem, type MediaItem, type ScanTask, type FavoriteState,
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
      void qc.invalidateQueries({ queryKey: ['stats'] });
      void qc.invalidateQueries({ queryKey: ['home', 'rows'] });
    },
  });
}

/** 单集外挂字幕轨（播放器字幕面板用） */
export function useSubtitles(episodeId: number | undefined) {
  return useQuery({
    queryKey: ['subtitles', episodeId],
    queryFn: () => api.getSubtitles(episodeId!),
    enabled: episodeId !== undefined && episodeId > 0,
  });
}

/** 保存片头跳过秒数，成功后让详情缓存失效以刷新 */
export function useSaveIntro(mediaId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (introEndSec: number) => api.saveIntro(mediaId, introEndSec),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['media', mediaId] });
    },
  });
}

/**
 * 媒体库扫描：触发扫描后轮询任务状态，完成后让资料相关缓存失效。
 * 轮询在组件卸载时清理，避免对已卸载组件 setState。
 */
export function useLibraryScan() {
  const queryClient = useQueryClient();
  const [task, setTask] = useState<ScanTask | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    if (!task || task.status !== 'running') return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      try {
        const next = await api.getScanTask(task.id);
        if (cancelled) return;
        setTask(next);
        if (next.status === 'done') {
          // 扫描完成后刷新所有依赖媒体库的视图
          await Promise.all([
            queryClient.invalidateQueries({ queryKey: ['home', 'rows'] }),
            queryClient.invalidateQueries({ queryKey: ['media', 'all'] }),
            queryClient.invalidateQueries({ queryKey: ['categories'] }),
          ]);
          return;
        }
        if (next.status === 'failed') return;
        timer = setTimeout(poll, 900);
      } catch {
        if (!cancelled) {
          setError('扫描状态查询失败，请稍后重试');
          setTask(null);
        }
      }
    };
    void poll();
    return () => { cancelled = true; clearTimeout(timer); };
  }, [task?.id, task?.status, queryClient]);

  const start = async () => {
    setError(null);
    setStarting(true);
    try {
      const { taskId } = await api.scan();
      setTask({ id: taskId, status: 'running', result: null, error: null });
    } catch (e) {
      setError(e instanceof Error ? e.message : '无法启动扫描');
    } finally {
      setStarting(false);
    }
  };

  return { start, task, error, scanning: starting || task?.status === 'running' };
}

/** 外部源列表。 */
export function useSources() {
  return useQuery({ queryKey: ['sources'], queryFn: api.getSources });
}

/** 新增外部源。 */
export function useAddSource() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: { title: string; url: string; protocol: 'm3u8' | 'm3u' }) => api.addSource(body),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['sources'] }),
  });
}

/** 删除外部源。 */
export function useDeleteSource() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.deleteSource(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['sources'] }),
  });
}

/** 收藏列表：按状态过滤。 */
export function useFavorites(state?: FavoriteState) {
  return useQuery({
    queryKey: ['favorites', state ?? 'all'],
    queryFn: () => api.getFavorites(state),
  });
}

/** 观看历史。 */
export function useHistory() {
  return useQuery({ queryKey: ['history'], queryFn: api.getHistory });
}

/** 观影统计（V3）。进度上报成功后会随 ['progress'] 一并刷新。 */
export function useStats() {
  return useQuery({ queryKey: ['stats'], queryFn: api.getStats });
}

/** 设置收藏状态（favorite / watch_later），成功后刷新收藏列表。 */
export function useSetFavorite() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ mediaId, state }: { mediaId: number; state: FavoriteState }) =>
      api.setFavorite(mediaId, state),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['favorites'] }),
  });
}

/** 取消收藏状态。 */
export function useRemoveFavorite() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ mediaId, state }: { mediaId: number; state: FavoriteState }) =>
      api.removeFavorite(mediaId, state),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['favorites'] }),
  });
}

/** 删除单条观看历史。 */
export function useDeleteHistory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (episodeId: number) => api.deleteHistory(episodeId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['history', 'progress'] }),
  });
}

/** 清空观看历史。 */
export function useClearHistory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: api.clearHistory,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['history', 'progress'] }),
  });
}

/**
 * 服务端搜索：关键词经 300ms 防抖后请求 /search，空词不发起请求。
 * debouncedQuery 供输入框之外显示"正在等待输入"状态用。
 */
export function useDebounced(value: string, delay = 300): string {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

/** 服务端关键词搜索，返回展示模型列表。 */
export function useSearch(query: string) {
  const keyword = query.trim();
  return useQuery({
    queryKey: ['search', keyword],
    queryFn: async () => (await api.search(keyword)).items.map((m) => toMediaItem(m)),
    enabled: keyword.length > 0,
  });
}

/** 打开详情时按需拉详情并映射（供卡片点击后用） */
export function useDetailAsItem(id: number | undefined): MediaItem | undefined {
  const { data } = useMediaDetail(id);
  return data ? detailToItem(data) : undefined;
}

export { detailToItem };
