// Copyright (C) 2026 xiaoyu-hue
// SPDX-License-Identifier: GPL-3.0-or-later
// 完整许可见项目根目录 LICENSE.

import { useEffect, useRef, useState, type ReactNode } from 'react';
import Artplayer from 'artplayer';
import Hls from 'hls.js';
import { ArrowLeft, CircleAlert, RotateCw } from 'lucide-react';
import { api } from '@/api/client';
import type { Source } from '@/api/types';
import { enterLandscapeFullscreen, exitLandscapeFullscreen, isFullscreen } from './fullscreen';
import './player.css';
import './source-player.css';

export interface SourcePlayerPageProps {
  source: Source;
  onBack: () => void;
}

/** 外部源播放页：仅处理用户自配的 m3u8 地址，不做内容发现与推荐。 */
export function SourcePlayerPage({ source, onBack }: SourcePlayerPageProps): ReactNode {
  const mountRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<HTMLElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [url, setUrl] = useState<string | null>(null);

  const toggleFullscreen = () => {
    if (isFullscreen()) {
      void exitLandscapeFullscreen();
      return;
    }
    // 全屏整个播放器容器，保证顶部横屏按钮在全屏后仍可见可点
    if (playerRef.current) void enterLandscapeFullscreen(playerRef.current);
  };

  // 先经后端读取源元数据（协议白名单在后端校验），失败给出明确提示
  useEffect(() => {
    let cancelled = false;
    setError(null);
    setUrl(null);
    api.getSourceStream(source.id).then((data) => {
      if (cancelled) return;
      if (data.protocol !== 'm3u8') {
        setError('该源类型为 M3U（播放列表），暂不支持直接播放；请添加具体的 M3U8 地址。');
        return;
      }
      const canPlay = Hls.isSupported() || document.createElement('video').canPlayType('application/vnd.apple.mpegurl');
      if (!canPlay) {
        setError('当前浏览器不支持 HLS 播放，请换用 Chrome、Edge 或 Safari。');
        return;
      }
      setUrl(data.url);
    }).catch((e) => {
      if (!cancelled) setError(e instanceof Error ? e.message : '读取源失败');
    });
    return () => { cancelled = true; };
  }, [source.id]);

  useEffect(() => {
    if (!url || !mountRef.current) return;
    let hls: Hls | null = null;
    const art = new Artplayer({
      container: mountRef.current,
      url,
      type: 'm3u8',
      autoplay: false,
      controls: [],
      setting: false,
      contextmenu: [],
      fullscreen: false,
      hotkey: false,
      customType: {
        m3u8: (video, streamUrl) => {
          if (video.canPlayType('application/vnd.apple.mpegurl')) {
            video.src = streamUrl;
            return;
          }
          hls = new Hls({ enableWorker: true });
          hls.loadSource(streamUrl);
          hls.attachMedia(video);
          hls.on(Hls.Events.ERROR, (_evt, data) => {
            if (data.fatal) setError(`播放失败：${data.type === 'networkError' ? '网络错误或地址不可达' : data.type}`);
          });
        },
      },
    });
    return () => {
      // StrictMode 下 effect 会双调用，必须彻底释放 hls 否则分片加载被中断
      if (hls) { hls.stopLoad(); hls.destroy(); hls = null; }
      art.destroy();
    };
  }, [url]);

  return (
    <main ref={playerRef} className="kj-player kj-source-player">
      <header className="kj-source-player__top">
        <button type="button" className="kj-player__btn" onClick={onBack} aria-label="返回">
          <ArrowLeft size={22} />
        </button>
        <span className="kj-player__top-title">{source.title}</span>
        <button type="button" className="kj-player__btn kj-source-player__fs" onClick={toggleFullscreen} aria-label="横屏播放">
          <RotateCw size={20} />
        </button>
      </header>
      <div className="kj-player__art kj-source-player__stage" ref={mountRef} />
      {error && (
        <div className="kj-source-player__error" role="alert">
          <CircleAlert size={20} aria-hidden="true" />
          <p>{error}</p>
        </div>
      )}
    </main>
  );
}
