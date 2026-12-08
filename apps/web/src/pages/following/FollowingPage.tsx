// Copyright (C) 2026 xiaoyu-hue
// SPDX-License-Identifier: GPL-3.0-or-later
// 完整许可见项目根目录 LICENSE。

import { Play } from 'lucide-react';
import { useProgress } from '@/api/hooks';
import type { MediaItem } from '@/api/types';
import '../pages.css';

export interface FollowingPageProps {
  onOpen: (item: MediaItem) => void;
}

/** 追剧：正在追的剧集，来自真实观看进度。 */
export function FollowingPage({ onOpen }: FollowingPageProps): React.ReactNode {
  const { data: items = [], isLoading } = useProgress();

  return (
    <main className="kj-page">
      <header className="kj-page__header">
        <h1 className="kj-page__title">追剧</h1>
        <p className="kj-page__subtitle">接着上次的进度看</p>
      </header>
      {isLoading ? (
        <p className="kj-page__subtitle kj-empty-hint">正在读取观看进度…</p>
      ) : items.length > 0 ? (
        <div className="kj-follow-list">
          {items.map((item) => (
            <article className="kj-follow-item" key={item.id}>
              <button
                type="button"
                className="kj-follow-item__cover"
                style={{ backgroundColor: item.tone }}
                onClick={() => onOpen(item)}
                aria-label={`打开${item.title}`}
              />
              <div className="kj-follow-item__body">
                <h2 className="kj-follow-item__title">{item.title}</h2>
                <p className="kj-follow-item__meta">
                  {item.episode} · {Math.round((item.progress ?? 0) * 100)}%
                </p>
                {item.watchDate && (
                  <span className="kj-follow-item__update">{item.watchDate}观看</span>
                )}
                <button type="button" className="kj-follow-item__play" onClick={() => onOpen(item)}>
                  <Play size={16} fill="currentColor" aria-hidden="true" /> 继续播放
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <p className="kj-page__subtitle kj-empty-hint">还没有观看记录，去首页挑一部开始看吧。</p>
      )}
    </main>
  );
}
