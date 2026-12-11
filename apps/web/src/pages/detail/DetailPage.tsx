// Copyright (C) 2026 xiaoyu-hue
// SPDX-License-Identifier: GPL-3.0-or-later
// 完整许可见项目根目录 LICENSE。

import { Heart, BookmarkPlus, Check } from 'lucide-react';
import {
  useMediaDetail, useFavorites, useSetFavorite, useRemoveFavorite,
} from '@/api/hooks';
import { detailToItem, type MediaItem, type FavoriteState } from '@/api/types';
import '../pages.css';

export interface DetailPageProps {
  item: MediaItem;
  onPlay: (item: MediaItem, episode?: number) => void;
}

/** 详情页：大海报 + 简介 + 选集面板（来自真实集数，标记已看）。 */
export function DetailPage({ item, onPlay }: DetailPageProps): React.ReactNode {
  const { data: detail, isLoading } = useMediaDetail(item.mediaId);
  const { data: favorites = [] } = useFavorites();
  const setFavorite = useSetFavorite();
  const removeFavorite = useRemoveFavorite();
  const full = detail ? detailToItem(detail) : item;
  const episodes = full.episodes ?? [];
  const myStates = favorites.filter((f) => f.id === item.mediaId).map((f) => f.state);
  // 已看集数：进度数据中当前集之前的视为已看（简化标记）
  const watchedCount = Math.max(0, (item.episodeId ? parseInt(item.episode ?? '0', 10) : 0) - 1);

  const toggle = (state: FavoriteState) => {
    if (myStates.includes(state)) {
      removeFavorite.mutate({ mediaId: item.mediaId, state });
    } else {
      setFavorite.mutate({ mediaId: item.mediaId, state });
    }
  };

  return (
    <main className="kj-page">
      <div className="kj-detail">
        <div className="kj-detail__poster" style={{ backgroundColor: full.tone }}>
          {full.title}
        </div>
        <div>
          <h1 className="kj-detail__title">{full.title}</h1>
          <p className="kj-detail__meta">
            {full.category} · {full.year || '—'} · {episodes.length > 0 ? `全 ${episodes.length} 集` : full.type === 'movie' ? '电影' : ''}
          </p>
          <p className="kj-detail__desc">
            {full.description || (isLoading ? '正在加载简介…' : '这部作品暂未填写简介。')}
          </p>
          <div className="kj-detail__actions" role="group" aria-label="收藏操作">
            <button
              type="button"
              className="kj-detail__fav"
              data-active={myStates.includes('favorite')}
              aria-pressed={myStates.includes('favorite')}
              disabled={setFavorite.isPending || removeFavorite.isPending}
              onClick={() => toggle('favorite')}
            >
              {myStates.includes('favorite') ? <Check size={16} aria-hidden="true" /> : <Heart size={16} aria-hidden="true" />}
              {myStates.includes('favorite') ? '已收藏' : '收藏'}
            </button>
            <button
              type="button"
              className="kj-detail__fav"
              data-active={myStates.includes('watch_later')}
              aria-pressed={myStates.includes('watch_later')}
              disabled={setFavorite.isPending || removeFavorite.isPending}
              onClick={() => toggle('watch_later')}
            >
              {myStates.includes('watch_later') ? <Check size={16} aria-hidden="true" /> : <BookmarkPlus size={16} aria-hidden="true" />}
              {myStates.includes('watch_later') ? '已加入' : '稍后再看'}
            </button>
          </div>
          {isLoading ? (
            <p className="kj-page__subtitle kj-empty-hint">正在加载选集…</p>
          ) : episodes.length > 0 ? (
            <div className="kj-episodes" role="group" aria-label="选集">
              {episodes.map((ep) => (
                <button
                  type="button"
                  key={ep.id}
                  className="kj-episode"
                  data-watched={ep.episodeNo <= watchedCount}
                  onClick={() => onPlay(full, ep.episodeNo)}
                  aria-label={`第 ${ep.episodeNo} 集${ep.episodeNo <= watchedCount ? '（已看）' : ''}`}
                >
                  {ep.episodeNo}
                </button>
              ))}
            </div>
          ) : (
            <button type="button" className="kj-follow-item__play" onClick={() => onPlay(full)}>
              播放
            </button>
          )}
        </div>
      </div>
    </main>
  );
}
