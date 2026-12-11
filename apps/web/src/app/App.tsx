// Copyright (C) 2026 xiaoyu-hue
// SPDX-License-Identifier: GPL-3.0-or-later
// 完整许可见项目根目录 LICENSE。

import { useState } from 'react';
import { AppHeader } from '@/components/AppHeader';
import { BottomNav, type TabName } from '@/components/BottomNav';
import type { MediaItem } from '@/api/types';
import { HomePage } from '@/pages/home/HomePage';
import { LibraryPage } from '@/pages/library/LibraryPage';
import { FollowingPage } from '@/pages/following/FollowingPage';
import { ProfilePage } from '@/pages/profile/ProfilePage';
import { SearchPage } from '@/pages/search/SearchPage';
import { SettingsPage } from '@/pages/settings/SettingsPage';
import { SourcesPage } from '@/pages/sources/SourcesPage';
import { DetailPage } from '@/pages/detail/DetailPage';
import { PlayerPage } from '@/pages/player/PlayerPage';
import { SourcePlayerPage } from '@/pages/player/SourcePlayerPage';
import type { Source } from '@/api/types';
import './app.css';

type Overlay =
  | { name: 'detail'; item: MediaItem }
  | { name: 'player'; item: MediaItem; episode?: number }
  | { name: 'search' }
  | { name: 'settings' }
  | { name: 'sources' }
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
        <ProfilePage onSettings={() => setOverlay({ name: 'settings' })} onOpen={openDetail} />
      )}

      {overlay?.name === 'search' && <SearchPage onOpen={openDetail} />}
      {overlay?.name === 'settings' && <SettingsPage onSources={() => setOverlay({ name: 'sources' })} />}
      {overlay?.name === 'sources' && <SourcesPage onPlay={openSourcePlayer} />}
      {overlay?.name === 'detail' && <DetailPage item={overlay.item} onPlay={openPlayer} />}
      {overlay?.name === 'player' && <PlayerPage item={overlay.item} episode={overlay.episode} onBack={closeOverlay} />}
      {overlay?.name === 'sourcePlayer' && (
        <SourcePlayerPage source={overlay.source} onBack={closeOverlay} />
      )}

      {overlay === null && <BottomNav tab={tab} onChange={setTab} />}
    </>
  );
}
