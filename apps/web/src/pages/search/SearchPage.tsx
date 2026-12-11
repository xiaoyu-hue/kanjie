// Copyright (C) 2026 xiaoyu-hue
// SPDX-License-Identifier: GPL-3.0-or-later
// 完整许可见项目根目录 LICENSE。

import { Search, X } from 'lucide-react';
import { useState } from 'react';
import { MediaCard } from '@/features/media/MediaCard';
import { useDebounced, useMediaList, useSearch } from '@/api/hooks';
import type { MediaItem } from '@/api/types';
import '../pages.css';

export interface SearchPageProps {
  onOpen: (item: MediaItem) => void;
}

/** 搜索：输入即筛选真实片名与分类，含热门词快捷键。 */
export function SearchPage({ onOpen }: SearchPageProps): React.ReactNode {
  const [query, setQuery] = useState('');
  const debounced = useDebounced(query.trim(), 300);
  const { data: results = [], isLoading, isFetching } = useSearch(debounced);
  const { data: items = [] } = useMediaList();
  const hotWords = items.slice(0, 4).map((i) => i.title);
  const trimmed = debounced.trim();
  const waiting = query.trim() !== debounced;

  return (
    <main className="kj-page">
      <header className="kj-page__header">
        <h1 className="kj-page__title">搜索</h1>
      </header>
      <div className="kj-search">
        <label className="kj-search__box">
          <Search size={18} aria-hidden="true" />
          <input
            type="search"
            value={query}
            placeholder="搜索片名、分类"
            aria-label="搜索片名或分类"
            onChange={(e) => setQuery(e.target.value)}
          />
          {query && (
            <button type="button" className="kj-search__clear" aria-label="清空搜索" onClick={() => setQuery('')}>
              <X size={16} />
            </button>
          )}
        </label>

        {!query.trim() && hotWords.length > 0 && (
          <div className="kj-search__hot">
            <h2 className="kj-settings__label">热门搜索</h2>
            <div className="kj-search__hot-words">
              {hotWords.map((word) => (
                <button type="button" key={word} className="kj-chip" onClick={() => setQuery(word)}>{word}</button>
              ))}
            </div>
          </div>
        )}

        {query.trim() && (
          <section className="kj-search__results" aria-label="搜索结果">
            <h2 className="kj-settings__label">
              {isLoading || waiting || isFetching ? '正在搜索…' : `找到 ${results.length} 个结果`}
            </h2>
            {(isLoading || waiting || isFetching) ? (
              <p className="kj-page__subtitle">正在搜索…</p>
            ) : results.length > 0 ? (
              <div className="kj-grid">
                {results.map((item) => (
                  <MediaCard key={item.id} item={item} onOpen={onOpen} size="grid" />
                ))}
              </div>
            ) : (
              <p className="kj-page__subtitle">没有找到「{trimmed}」，换个关键词试试</p>
            )}
          </section>
        )}
      </div>
    </main>
  );
}
