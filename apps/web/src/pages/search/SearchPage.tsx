import { Search, X } from 'lucide-react';
import { useState } from 'react';
import { MediaCard } from '@/features/media/MediaCard';
import { allItems, type MediaItem } from '@/features/media/mockData';
import '../pages.css';

export interface SearchPageProps {
  onOpen: (item: MediaItem) => void;
}

const hotWords = ['深海回声', '电影', '国漫', '夜航西飞'];

/** 搜索：输入即筛选片名与分类，含热门词快捷键。 */
export function SearchPage({ onOpen }: SearchPageProps): React.ReactNode {
  const [query, setQuery] = useState('');
  const trimmed = query.trim();
  const results = trimmed
    ? allItems.filter((i) =>
        i.title.toLowerCase().includes(trimmed.toLowerCase()) || i.category.includes(trimmed))
    : [];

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

        {!trimmed && (
          <div className="kj-search__hot">
            <h2 className="kj-settings__label">热门搜索</h2>
            <div className="kj-search__hot-words">
              {hotWords.map((word) => (
                <button type="button" key={word} className="kj-chip" onClick={() => setQuery(word)}>{word}</button>
              ))}
            </div>
          </div>
        )}

        {trimmed && (
          <section className="kj-search__results" aria-label="搜索结果">
            <h2 className="kj-settings__label">找到 {results.length} 个结果</h2>
            {results.length > 0 ? (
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
