// Copyright (C) 2026 xiaoyu-hue
// SPDX-License-Identifier: GPL-3.0-or-later
// 完整许可见项目根目录 LICENSE.

import { useRef, useState } from 'react';
import { FileUp, Play, Plus, Trash2 } from 'lucide-react';
import { useSources, useAddSource, useDeleteSource } from '@/api/hooks';
import type { Source } from '@/api/types';
import '../pages.css';

export interface SourcesPageProps {
  onPlay: (source: Source) => void;
}

/** 从 URL 推断协议：仅 m3u8 / m3u 白名单，其他返回 null。 */
function guessProtocol(url: string): 'm3u8' | 'm3u' | null {
  const clean = url.split(/[?#]/)[0]!.toLowerCase();
  if (clean.endsWith('.m3u8') || clean.includes('/index.m3u8')) return 'm3u8';
  if (clean.endsWith('.m3u')) return 'm3u';
  // 无扩展名时，带 query 的流地址多为 m3u8
  if (url.includes('?') && !clean.endsWith('.mp4')) return 'm3u8';
  return null;
}

/** 解析 m3u 文本：#EXTINF 行后的名称作为标题，非注释非空行作为地址。 */
function parseM3u(text: string): Array<{ title: string; url: string; protocol: 'm3u8' | 'm3u' }> {
  const lines = text.split(/\r?\n/).map((l) => l.trim());
  const out: Array<{ title: string; url: string; protocol: 'm3u8' | 'm3u' }> = [];
  let pendingTitle = '';
  for (const line of lines) {
    if (!line || line.startsWith('#')) {
      if (line.startsWith('#EXTINF:')) {
        const name = line.slice(line.indexOf(',') + 1).trim();
        if (name) pendingTitle = name;
      }
      continue;
    }
    const protocol = guessProtocol(line);
    if (protocol) {
      out.push({ title: pendingTitle || line.split('/').pop() || `源 ${out.length + 1}`, url: line, protocol });
    }
    pendingTitle = '';
  }
  return out;
}

/** 源管理：列出、新增、删除、m3u 文件导入；不支持协议明确提示，不白屏。 */
export function SourcesPage({ onPlay }: SourcesPageProps): React.ReactNode {
  const { data: sources = [], isLoading } = useSources();
  const addSource = useAddSource();
  const deleteSource = useDeleteSource();
  const fileRef = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [protocol, setProtocol] = useState<'m3u8' | 'm3u'>('m3u8');
  const [message, setMessage] = useState<string | null>(null);

  const submit = () => {
    const t = title.trim();
    const u = url.trim();
    if (!t || !u) { setMessage('请填写标题和地址'); return; }
    addSource.mutate({ title: t, url: u, protocol }, {
      onSuccess: () => { setTitle(''); setUrl(''); setMessage('已添加'); },
      onError: (e) => setMessage(e instanceof Error ? e.message : '添加失败'),
    });
  };

  const importFile = async (file: File) => {
    const text = await file.text();
    const entries = parseM3u(text);
    if (entries.length === 0) {
      setMessage('文件里没有可识别的 m3u8 / m3u 地址');
      return;
    }
    let added = 0;
    for (const entry of entries) {
      try {
        await addSource.mutateAsync(entry);
        added++;
      } catch { /* 单条失败不影响其余条目 */ }
    }
    setMessage(`导入完成：${added} 条成功${added < entries.length ? `，${entries.length - added} 条失败或协议不支持` : ''}`);
  };

  return (
    <main className="kj-page">
      <header className="kj-page__header">
        <h1 className="kj-page__title">片源管理</h1>
        <p className="kj-page__subtitle">仅管理你自己配置的地址，应用不内置或推荐任何片源。</p>
      </header>

      <section className="kj-settings__group" aria-label="新增源">
        <h2 className="kj-settings__label">新增源</h2>
        <label className="kj-source__field">
          标题
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="例如：我的直播源" />
        </label>
        <label className="kj-source__field">
          地址
          <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://example.com/stream.m3u8" />
        </label>
        <div className="kj-source__protocol" role="group" aria-label="协议">
          {(['m3u8', 'm3u'] as const).map((p) => (
            <button
              type="button"
              key={p}
              data-active={protocol === p}
              aria-pressed={protocol === p}
              onClick={() => setProtocol(p)}
            >
              {p.toUpperCase()}
            </button>
          ))}
          <span className="kj-source__hint">仅支持 M3U8 / M3U，RTMP 等协议不可用</span>
        </div>
        <button type="button" className="kj-source__primary" disabled={addSource.isPending} onClick={submit}>
          <Plus size={16} aria-hidden="true" /> 添加
        </button>
        <button type="button" className="kj-source__import" onClick={() => fileRef.current?.click()}>
          <FileUp size={16} aria-hidden="true" /> 导入 .m3u 文件
        </button>
        <input
          ref={fileRef}
          type="file"
          accept=".m3u,.m3u8,text/plain"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void importFile(file);
            e.target.value = '';
          }}
        />
        {message && <p className="kj-source__message" role="status">{message}</p>}
      </section>

      <section className="kj-settings__group" aria-label="已配置源">
        <h2 className="kj-settings__label">已配置源（{sources.length}）</h2>
        {isLoading ? (
          <p className="kj-page__subtitle kj-empty-hint">正在读取…</p>
        ) : sources.length === 0 ? (
          <p className="kj-page__subtitle kj-empty-hint">还没有配置源</p>
        ) : (
          <div className="kj-source__list">
            {sources.map((source) => (
              <div className="kj-source__item" key={source.id}>
                <div className="kj-source__info">
                  <strong>{source.title}</strong>
                  <small>{source.protocol.toUpperCase()} · {source.url}</small>
                </div>
                {source.protocol === 'm3u8' && (
                  <button
                    type="button"
                    className="kj-source__play"
                    aria-label={`播放「${source.title}」`}
                    onClick={() => onPlay(source)}
                  >
                    <Play size={16} aria-hidden="true" />
                  </button>
                )}
                <button
                  type="button"
                  className="kj-source__play"
                  aria-label={`删除「${source.title}」`}
                  disabled={deleteSource.isPending}
                  onClick={() => deleteSource.mutate(source.id)}
                >
                  <Trash2 size={16} aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
