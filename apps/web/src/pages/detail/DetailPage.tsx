import { allItems, type MediaItem } from '@/features/media/mockData';
import '../pages.css';

export interface DetailPageProps {
  item: MediaItem;
  onPlay: (item: MediaItem, episode?: number) => void;
}

/** 详情页：大海报 + 简介 + 按季分组的选集面板（标记已看）。 */
export function DetailPage({ item, onPlay }: DetailPageProps): React.ReactNode {
  const episodes = Array.from({ length: 24 }, (_, i) => i + 1);
  const watched = new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);

  return (
    <main className="kj-page">
      <div className="kj-detail">
        <div className="kj-detail__poster" style={{ backgroundColor: item.tone }}>
          {item.title}
        </div>
        <div>
          <h1 className="kj-detail__title">{item.title}</h1>
          <p className="kj-detail__meta">{item.category} · {item.year} · 全 24 集</p>
          <p className="kj-detail__desc">
            这是一段用于视觉预览的简介文本。详情页展示海报、基础信息、演职员与选集面板；
            选集按季分组并标记已看状态。接入真实数据后，此处显示影片的实际简介。
          </p>
          <div className="kj-episodes" role="group" aria-label="选集">
            {episodes.map((n) => (
              <button
                type="button"
                key={n}
                className="kj-episode"
                data-watched={watched.has(n)}
                onClick={() => onPlay(item, n)}
                aria-label={`第 ${n} 集${watched.has(n) ? '（已看）' : ''}`}
              >
                {n}
              </button>
            ))}
          </div>
        </div>
      </div>
      <span hidden>{allItems.length}</span>
    </main>
  );
}
