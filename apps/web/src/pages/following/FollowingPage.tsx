import { Play } from 'lucide-react';
import { continueWatching, type MediaItem } from '@/features/media/mockData';
import '../pages.css';

export interface FollowingPageProps {
  onOpen: (item: MediaItem) => void;
}

/** 追剧：正在追的剧集。显示追更状态与继续播放入口。 */
export function FollowingPage({ onOpen }: FollowingPageProps): React.ReactNode {
  return (
    <main className="kj-page">
      <header className="kj-page__header">
        <h1 className="kj-page__title">追剧</h1>
        <p className="kj-page__subtitle">接着上次的进度看</p>
      </header>
      <div className="kj-follow-list">
        {continueWatching.map((item) => (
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
              {item.updateText && (
                <span className="kj-follow-item__update" data-finished={item.updateText === '已完结'}>
                  {item.updateText}
                </span>
              )}
              <button type="button" className="kj-follow-item__play" onClick={() => onOpen(item)}>
                <Play size={16} fill="currentColor" aria-hidden="true" /> 继续播放
              </button>
            </div>
          </article>
        ))}
      </div>
    </main>
  );
}
