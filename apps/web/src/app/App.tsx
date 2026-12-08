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
import { DetailPage } from '@/pages/detail/DetailPage';
import { PlayerPage } from '@/pages/player/PlayerPage';
import './app.css';

type Overlay =
  | { name: 'detail'; item: MediaItem }
  | { name: 'player'; item: MediaItem; episode?: number }
  | { name: 'search' }
  | { name: 'settings' };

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
  const closeOverlay = () => setOverlay(null);

  // 详情页标题用作品名，其余子页用固定标题
  const overlayTitle = overlay
    ? overlay.name === 'detail' || overlay.name === 'player'
      ? overlay.item.title
      : overlay.name === 'search'
        ? '搜索'
        : '设置'
    : null;

  return (
    <>
      {overlay?.name !== 'player' && (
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
      {overlay?.name === 'settings' && <SettingsPage />}
      {overlay?.name === 'detail' && <DetailPage item={overlay.item} onPlay={openPlayer} />}
      {overlay?.name === 'player' && <PlayerPage item={overlay.item} episode={overlay.episode} onBack={closeOverlay} />}

      {overlay === null && <BottomNav tab={tab} onChange={setTab} />}
    </>
  );
}
