// Copyright (C) 2026 xiaoyu-hue
// SPDX-License-Identifier: GPL-3.0-or-later
// 完整许可见项目根目录 LICENSE。

import { useState } from 'react';
import { ChipsRow } from '@/features/media/ChipsRow';
import { MediaCard } from '@/features/media/MediaCard';
import { Shelf } from '@/features/media/Shelf';
import { useHomeRows } from '@/api/hooks';
import type { MediaItem } from '@/api/types';
import '../pages.css';

export interface HomePageProps {
  onOpen: (item: MediaItem) => void;
}

const categoryChips = [
  { key: 'all', label: '为你推荐' },
  { key: '影视世界', label: '影视' },
  { key: '动漫世界', label: '动漫' },
  { key: '电影', label: '电影' },
  { key: '国漫', label: '国漫' },
];

const FILM = ['电影', '电视剧', '综艺'];
const ANIME = ['漫剧', '国漫', '日漫'];

/** 首页：躺靠模式。顶部分类行 + 继续观看优先 + 最近添加 + 分类货架。 */
export function HomePage({ onOpen }: HomePageProps): React.ReactNode {
  const [category, setCategory] = useState('all');
  const { data, isLoading, isError, refetch } = useHomeRows();

  const inCategory = (item: MediaItem) => {
    if (category === 'all') return true;
    if (category === '影视世界') return FILM.includes(item.category);
    if (category === '动漫世界') return ANIME.includes(item.category);
    return item.category === category;
  };

  if (isLoading) {
    return (
      <main className="kj-page">
        <h1 className="kj-visually-hidden">看界 · 首页</h1>
        <p className="kj-page__subtitle kj-empty-hint">正在整理你的媒体库…</p>
      </main>
    );
  }

  if (isError || !data) {
    return (
      <main className="kj-page">
        <h1 className="kj-visually-hidden">看界 · 首页</h1>
        <p className="kj-page__subtitle kj-empty-hint">暂时读不到媒体库，请确认后端服务已启动。</p>
        <button type="button" className="kj-nav-btn" onClick={() => void refetch()}>重试</button>
      </main>
    );
  }

  const continueItems = data.continueWatching.filter(inCategory);
  const recentItems = data.recentlyAdded.filter(inCategory);
  const visibleShelves = data.shelves
    .map((s) => ({ ...s, items: s.items.filter(inCategory) }))
    .filter((s) => s.items.length > 0);
  const hero = recentItems[0];

  const empty = !hero && continueItems.length === 0 && visibleShelves.length === 0;

  return (
    <main className="kj-page">
      <h1 className="kj-visually-hidden">看界 · 首页</h1>
      <div className="kj-home-categories">
        <ChipsRow chips={categoryChips} active={category} onChange={setCategory} label="内容分类" />
      </div>

      {empty ? (
        <div className="kj-empty-state">
          <p className="kj-page__subtitle">媒体库还是空的</p>
          <p className="kj-page__subtitle kj-empty-hint">把影片放进媒体目录后，在设置里触发一次扫描即可。</p>
        </div>
      ) : (
        <>
          {hero && (
            <div className="kj-hero">
              <MediaCard item={hero} onOpen={onOpen} size="hero" />
            </div>
          )}
          {continueItems.length > 0 && <Shelf title="继续观看" items={continueItems} onOpen={onOpen} />}
          {recentItems.length > 0 && <Shelf title="最近添加" items={recentItems} onOpen={onOpen} />}
          {visibleShelves.map((s) => (
            <Shelf key={s.title} title={s.title} items={s.items} onOpen={onOpen} />
          ))}
          {!hero && continueItems.length === 0 && visibleShelves.length === 0 && (
            <p className="kj-page__subtitle kj-empty-hint">这个分类暂时没有内容</p>
          )}
        </>
      )}
    </main>
  );
}
