// Copyright (C) 2026 xiaoyu-hue
// SPDX-License-Identifier: GPL-3.0-or-later
// 完整许可见项目根目录 LICENSE。

import { SlidersHorizontal } from 'lucide-react';
import { useState } from 'react';
import { ChipsRow } from '@/features/media/ChipsRow';
import { FilterSheet } from '@/features/media/FilterSheet';
import { MediaCard } from '@/features/media/MediaCard';
import { useCategories, useMediaList } from '@/api/hooks';
import type { MediaItem } from '@/api/types';
import '../pages.css';

export interface LibraryPageProps {
  onOpen: (item: MediaItem) => void;
}

const quickCategories = ['全部', '电影', '电视剧', '国漫', '日漫', '漫剧'];
const FILM = ['电影', '电视剧', '综艺'];
const ANIME = ['漫剧', '国漫', '日漫'];

/** 资料库：前倾模式。顶部快捷 chips + 筛选抽屉 + 网格墙（侧栏已收纳）。 */
export function LibraryPage({ onOpen }: LibraryPageProps): React.ReactNode {
  const [active, setActive] = useState<string>('全部');
  const [sheetOpen, setSheetOpen] = useState(false);
  const { data: items = [], isLoading } = useMediaList();
  const { data: tree = [] } = useCategories();

  const match = (item: MediaItem) => {
    if (active === '全部' || active === '影视世界' || active === '动漫世界') return true;
    return item.category === active;
  };
  const visible = active === '影视世界'
    ? items.filter((i) => FILM.includes(i.category))
    : active === '动漫世界'
      ? items.filter((i) => ANIME.includes(i.category))
      : items.filter(match);

  const groups = tree.map((g) => ({ name: g.name, children: g.children.map((c) => c.name) }));

  return (
    <main className="kj-page">
      <header className="kj-page__header">
        <h1 className="kj-page__title">资料库</h1>
        <p className="kj-page__subtitle">按分类浏览你的收藏{items.length > 0 ? ` · ${items.length} 部` : ''}</p>
      </header>
      <div className="kj-library-bar">
        <ChipsRow
          chips={quickCategories.map((c) => ({ key: c, label: c }))}
          active={active}
          onChange={setActive}
          label="快捷分类"
        />
        <button type="button" className="kj-filter-btn" onClick={() => setSheetOpen(true)} aria-label="打开筛选">
          <SlidersHorizontal size={18} />
        </button>
      </div>

      {isLoading ? (
        <p className="kj-page__subtitle kj-empty-hint">正在整理你的媒体库…</p>
      ) : visible.length > 0 ? (
        <div className="kj-grid">
          {visible.map((item) => (
            <MediaCard key={item.id} item={item} onOpen={onOpen} size="grid" />
          ))}
        </div>
      ) : (
        <p className="kj-page__subtitle kj-empty-hint">这里还没有影片，换个分类或先扫描媒体目录。</p>
      )}

      <FilterSheet
        open={sheetOpen}
        groups={groups}
        active={active}
        onSelect={setActive}
        onClose={() => setSheetOpen(false)}
      />
    </main>
  );
}
