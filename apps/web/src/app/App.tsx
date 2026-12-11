// Copyright (C) 2026 xiaoyu-hue
// SPDX-License-Identifier: GPL-3.0-or-later
// 完整许可见项目根目录 LICENSE。

import { lazy, Suspense, useState } from 'react';
import { AppHeader } from '@/components/AppHeader';
import { BottomNav, type TabName } from '@/components/BottomNav';
import type { MediaItem } from '@/api/types';
import { HomePage } from '@/pages/home/HomePage';
import { LibraryPage } from '@/pages/library/LibraryPage';
import { FollowingPage } from '@/pages/following/FollowingPage';
import { ProfilePage } from '@/pages/profile/ProfilePage';
import type { Source } from '@/api/types';
import './app.css';

// 覆盖式子页按需加载：播放器相关的 artplayer / hls.js 体积较大，
// 拆成独立 chunk 后不进入首屏主包。四个常驻 tab 保持静态导入以保证首屏速度。
const SearchPage = lazy(() => import('@/pages/search/SearchPage').then((m) => ({ default: m.SearchPage })));
const SettingsPage = lazy(() => import('@/pages/settings/SettingsPage').then((m) => ({ default: m.SettingsPage })));
const SourcesPage = lazy(() => import('@/pages/sources/SourcesPage').then((m) => ({ default: m.SourcesPage })));
const DetailPage = lazy(() => import('@/pages/detail/DetailPage').then((m) => ({ default: m.DetailPage })));
const PlayerPage = lazy(() => import('@/pages/player/PlayerPage').then((m) => ({ default: m.PlayerPage })));
const SourcePlayerPage = lazy(() => import('@/pages/player/SourcePlayerPage').then((m) => ({ default: m.SourcePlayerPage })));
const StatsPage = lazy(() => import('@/pages/stats/StatsPage').then((m) => ({ default: m.StatsPage })));

/** 子页加载时的占位，避免切换时白屏；尊重减少动画偏好。 */
function PageFallback() {
  return (
    <div className="kj-page-fallback" role="status" aria-label="页面加载中">
      <span className="kj-page-fallback__spinner" aria-hidden="true" />
    </div>
  );
}

type Overlay =
  | { name: 'detail'; item: MediaItem }
  | { name: 'player'; item: MediaItem; episode?: number }
  | { name: 'search' }
  | { name: 'settings' }
  | { name: 'sources' }
  | { name: 'stats' }
  | { name: 'sourcePlayer'; source: Source };

const tabTitles: Record<TabName, string> = {
  home: '看界',
  library: '资料库',
  following: '追剧',
  profile: '我的',
};

/** 移动端骨架：4 tab + 顶栏 + 子页覆盖。演示控件已移除，主题入口迁入设置。 */
export default function App(): React.ReactNode {
  const [tab, setTab] = useState<TabName>('home');
  const [overlay, setOverlay] = useState<Overlay | null>(null);

  const openDetail = (item: MediaItem) => setOverlay({ name: 'detail', item });
  const openPlayer = (item: MediaItem, episode?: number) => setOverlay({ name: 'player', item, episode });
  const openSourcePlayer = (source: Source) => setOverlay({ name: 'sourcePlayer', source });
  const closeOverlay = () => setOverlay(null);

  // 详情页标题用作品名，其余子页用固定标题
  const overlayTitle = overlay
    ? overlay.name === 'detail' || overlay.name === 'player'
      ? overlay.item.title
      : overlay.name === 'search'
        ? '搜索'
        : overlay.name === 'sources'
          ? '片源管理'
          : overlay.name === 'stats'
            ? '观影统计'
            : overlay.name === 'sourcePlayer'
              ? overlay.source.title
              : '设置'
    : null;

  return (
    <>
      {overlay?.name !== 'player' && overlay?.name !== 'sourcePlayer' && (
        <AppHeader
          title={overlayTitle ?? tabTitles[tab]}
          variant={overlay ? 'sub' : 'tabs'}
          onBack={overlay ? closeOverlay : undefined}
          onSearch={overlay ? undefined : () => setOverlay({ name: 'search' })}
          onSettings={overlay ? undefined : () => setOverlay({ name: 'settings' })}
        />
      )}

      {overlay === null && tab === 'home' && <HomePage onOpen={openDetail} />}
      {overlay === null && tab === 'library' && <LibraryPage onOpen={openDetail} />}
      {overlay === null && tab === 'following' && <FollowingPage onOpen={openDetail} />}
      {overlay === null && tab === 'profile' && (
        <ProfilePage
          onSettings={() => setOverlay({ name: 'settings' })}
          onStats={() => setOverlay({ name: 'stats' })}
          onOpen={openDetail}
        />
      )}

      <Suspense fallback={<PageFallback />}>
        {overlay?.name === 'search' && <SearchPage onOpen={openDetail} />}
        {overlay?.name === 'settings' && <SettingsPage onSources={() => setOverlay({ name: 'sources' })} />}
        {overlay?.name === 'sources' && <SourcesPage onPlay={openSourcePlayer} />}
        {overlay?.name === 'stats' && <StatsPage />}
        {overlay?.name === 'detail' && <DetailPage item={overlay.item} onPlay={openPlayer} />}
        {overlay?.name === 'player' && <PlayerPage item={overlay.item} episode={overlay.episode} onBack={closeOverlay} />}
        {overlay?.name === 'sourcePlayer' && (
          <SourcePlayerPage source={overlay.source} onBack={closeOverlay} />
        )}
      </Suspense>

      {overlay === null && <BottomNav tab={tab} onChange={setTab} />}
    </>
  );
}
