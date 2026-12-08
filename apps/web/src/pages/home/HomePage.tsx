import { useState } from 'react';
import { ChipsRow } from '@/features/media/ChipsRow';
import { MediaCard } from '@/features/media/MediaCard';
import { Shelf } from '@/features/media/Shelf';
import { continueWatching, recentlyAdded, shelves, type MediaItem } from '@/features/media/mockData';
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

/** 首页：躺靠模式。顶部分类行 + 继续观看优先 + 最近添加 + 分类货架。 */
export function HomePage({ onOpen }: HomePageProps): React.ReactNode {
  const [category, setCategory] = useState('all');

  const inCategory = (item: MediaItem) => {
    if (category === 'all') return true;
    if (category === '影视世界') return ['电影', '电视剧', '综艺'].includes(item.category);
    if (category === '动漫世界') return ['漫剧', '国漫', '日漫'].includes(item.category);
    return item.category === category;
  };

  const visibleShelves = shelves
    .map((s) => ({ ...s, items: s.items.filter(inCategory) }))
    .filter((s) => s.items.length > 0);
  const hero = recentlyAdded.find(inCategory) ?? recentlyAdded[0]!;
  const continueItems = continueWatching.filter(inCategory);
  const recentItems = recentlyAdded.filter(inCategory);

  return (
    <main className="kj-page">
      <h1 className="kj-visually-hidden">看界 · 首页</h1>
      <div className="kj-home-categories">
        <ChipsRow chips={categoryChips} active={category} onChange={setCategory} label="内容分类" />
      </div>
      <div className="kj-hero">
        <MediaCard item={hero} onOpen={onOpen} size="hero" />
      </div>

      {continueItems.length > 0 && <Shelf title="继续观看" items={continueItems} onOpen={onOpen} />}
      {recentItems.length > 0 && <Shelf title="最近添加" items={recentItems} onOpen={onOpen} />}
      {visibleShelves.map((s) => (
        <Shelf key={s.title} title={s.title} items={s.items} onOpen={onOpen} />
      ))}
      {visibleShelves.length === 0 && recentItems.length === 0 && (
        <p className="kj-page__subtitle kj-empty-hint">这个分类暂时没有内容</p>
      )}
    </main>
  );
}
