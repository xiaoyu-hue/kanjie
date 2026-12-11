// Copyright (C) 2026 xiaoyu-hue
// SPDX-License-Identifier: GPL-3.0-or-later
// 完整许可见项目根目录 LICENSE。

import { BarChart3, BookmarkPlus, ChevronRight, Clock3, Heart, Settings2, Trash2 } from 'lucide-react';
import { MediaCard } from '@/features/media/MediaCard';
import {
  useFavorites, useHistory, useRemoveFavorite, useDeleteHistory, useClearHistory,
} from '@/api/hooks';
import {
  historyToItem, toneFor, typeLabel, type FavoriteState, type MediaItem,
} from '@/api/types';
import '../pages.css';

export interface ProfilePageProps {
  onSettings: () => void;
  onStats: () => void;
  onOpen: (item: MediaItem) => void;
}

/** 收藏行 → 展示模型。FavoriteRow 的 id/title/type/year 与 RawMedia 同形。 */
function favoriteToItem(row: { id: number; title: string; type: string; year: number | null }): MediaItem {
  return {
    id: String(row.id),
    mediaId: row.id,
    title: row.title,
    category: typeLabel(row.type),
    year: row.year ?? 0,
    tone: toneFor(row.id),
    type: row.type,
  };
}

/** 我的：观看历史（可删）、收藏、稍后再看、设置入口。 */
export function ProfilePage({ onSettings, onStats, onOpen }: ProfilePageProps): React.ReactNode {
  const { data: favorites = [], isLoading: favLoading } = useFavorites();
  const { data: history = [], isLoading } = useHistory();
  const removeFavorite = useRemoveFavorite();
  const deleteHistory = useDeleteHistory();
  const clearHistory = useClearHistory();

  const renderFavRow = (state: FavoriteState) => {
    const rows = favorites.filter((f) => f.state === state);
    if (rows.length === 0) return <p className="kj-page__subtitle kj-empty-hint">还没有条目</p>;
    return (
      <div className="kj-shelf__track">
        {rows.map((row) => (
          <div className="kj-history-item" key={`${state}-${row.id}`}>
            <MediaCard item={favoriteToItem(row)} onOpen={onOpen} size="shelf" />
            <button
              type="button"
              className="kj-history-item__remove"
              aria-label={`取消收藏「${row.title}」`}
              disabled={removeFavorite.isPending}
              onClick={() => removeFavorite.mutate({ mediaId: row.id, state })}
            >
              <Trash2 size={14} aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
    );
  };

  return (
    <main className="kj-page">
      <header className="kj-page__header">
        <h1 className="kj-page__title">我的</h1>
        <p className="kj-page__subtitle">你的收藏与设置</p>
      </header>

      <section className="kj-profile-section" aria-label="我的收藏">
        <h2 className="kj-profile-section__title"><Heart size={18} aria-hidden="true" /> 我的收藏</h2>
        {favLoading ? <p className="kj-page__subtitle kj-empty-hint">正在读取…</p> : renderFavRow('favorite')}
      </section>

      <section className="kj-profile-section" aria-label="稍后再看">
        <h2 className="kj-profile-section__title"><BookmarkPlus size={18} aria-hidden="true" /> 稍后再看</h2>
        {favLoading ? <p className="kj-page__subtitle kj-empty-hint">正在读取…</p> : renderFavRow('watch_later')}
      </section>

      <section className="kj-profile-section" aria-label="观看历史">
        <div className="kj-profile-section__head">
          <h2 className="kj-profile-section__title"><Clock3 size={18} aria-hidden="true" /> 观看历史</h2>
          {history.length > 0 && (
            <button
              type="button"
              className="kj-profile-section__clear"
              disabled={clearHistory.isPending}
              onClick={() => clearHistory.mutate()}
            >
              清空
            </button>
          )}
        </div>
        {isLoading ? (
          <p className="kj-page__subtitle kj-empty-hint">正在读取…</p>
        ) : history.length > 0 ? (
          <div className="kj-shelf__track">
            {history.map((row) => (
              <div className="kj-history-item" key={row.episode_id}>
                <MediaCard item={historyToItem(row)} onOpen={onOpen} size="shelf" />
                <button
                  type="button"
                  className="kj-history-item__remove"
                  aria-label={`删除「${row.title}」的观看记录`}
                  disabled={deleteHistory.isPending}
                  onClick={() => deleteHistory.mutate(row.episode_id)}
                >
                  <Trash2 size={14} aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="kj-page__subtitle kj-empty-hint">还没有观看记录</p>
        )}
      </section>

      <div className="kj-profile">
        <button type="button" className="kj-profile__row" onClick={onStats}>
          <BarChart3 size={20} aria-hidden="true" />
          <span>观影统计</span>
          <ChevronRight size={18} aria-hidden="true" />
        </button>
        <button type="button" className="kj-profile__row" onClick={onSettings}>
          <Settings2 size={20} aria-hidden="true" />
          <span>设置</span>
          <ChevronRight size={18} aria-hidden="true" />
        </button>
      </div>
    </main>
  );
}
