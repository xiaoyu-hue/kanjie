import { ChevronRight, Clock3, Heart, Settings2 } from 'lucide-react';
import { MediaCard } from '@/features/media/MediaCard';
import { favorites, watchHistory, type MediaItem } from '@/features/media/mockData';
import '../pages.css';

export interface ProfilePageProps {
  onSettings: () => void;
  onOpen: (item: MediaItem) => void;
}

/** 我的：观看历史、收藏、设置入口。 */
export function ProfilePage({ onSettings, onOpen }: ProfilePageProps): React.ReactNode {
  return (
    <main className="kj-page">
      <header className="kj-page__header">
        <h1 className="kj-page__title">我的</h1>
        <p className="kj-page__subtitle">你的收藏与设置</p>
      </header>

      <section className="kj-profile-section" aria-label="观看历史">
        <h2 className="kj-profile-section__title"><Clock3 size={18} aria-hidden="true" /> 观看历史</h2>
        <div className="kj-shelf__track">
          {watchHistory.map((item) => (
            <div className="kj-history-item" key={item.id}>
              <MediaCard item={item} onOpen={onOpen} size="shelf" />
              <span className="kj-history-item__date">{item.watchDate}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="kj-profile-section" aria-label="我的收藏">
        <h2 className="kj-profile-section__title"><Heart size={18} aria-hidden="true" /> 我的收藏</h2>
        <div className="kj-shelf__track">
          {favorites.map((item) => (
            <MediaCard key={item.id} item={item} onOpen={onOpen} size="shelf" />
          ))}
        </div>
      </section>

      <div className="kj-profile">
        <button type="button" className="kj-profile__row" onClick={onSettings}>
          <Settings2 size={20} aria-hidden="true" />
          <span>设置</span>
          <ChevronRight size={18} aria-hidden="true" />
        </button>
      </div>
    </main>
  );
}
