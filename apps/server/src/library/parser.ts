// Copyright (C) 2026 xiaoyu-hue
// SPDX-License-Identifier: GPL-3.0-or-later
// 完整许可见项目根目录 LICENSE。

import { guessit } from 'guessit-js';

export type ParsedKind = 'movie' | 'episode';
export type ParseSource = 'native' | 'guessit' | 'unmatched';

export interface ParsedName {
  title: string;
  year?: number;
  season: number;
  episode?: number;
  kind: ParsedKind;
  source: ParseSource;
}

const VIDEO_EXT = /\.(mkv|mp4|avi|mov|m4v|ts|wmv|flv|webm|rmvb|rm|vob|m2ts)$/i;

/** 去掉扩展名与常见发行噪声，得到可读片名。 */
function cleanTitle(raw: string): string {
  let s = raw.replace(VIDEO_EXT, '');
  s = s
    .replace(/[\[\(【][^\]\)】]*[\]\)】]/g, ' ')
    .replace(/\b(1080p|720p|2160p|4K|BluRay|WEB-?DL|x264|x265|HEVC|AAC|DDP5\.1|H\.264|H\.265)\b/gi, ' ')
    .replace(/[._]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return s;
}

/** 自研解析：文档04约定的三种命名（S01E02 / 第01集 / 片名(年份)）。 */
function parseNative(fileName: string, parentName?: string): ParsedName | null {
  const base = fileName.replace(VIDEO_EXT, '');
  let title = '';
  let year: number | undefined;
  let season = 1;
  let episode: number | undefined;

  // 剧集：片名 S01E02
  const s01e02 = base.match(/\bS(\d{1,2})E(\d{1,4})\b/i);
  if (s01e02) {
    season = Number(s01e02[1]);
    episode = Number(s01e02[2]);
    title = cleanTitle(base.slice(0, s01e02.index));
  }

  // 剧集：第01集 / EP01（标题多来自父目录）
  if (episode === undefined) {
    const cnEp = base.match(/第\s*(\d{1,4})\s*集/);
    const epTag = base.match(/\bE(?:P)?\s*(\d{1,4})\b/i);
    const m = cnEp ?? epTag;
    if (m) {
      episode = Number(m[1]);
      const seasonTag = base.match(/(?:Season|S)\s*(\d{1,2})/i);
      if (seasonTag) season = Number(seasonTag[1]);
      title = cleanTitle(base.slice(0, m.index)) || cleanTitle(parentName ?? '');
    }
  }

  // 电影：片名 (2024) / 片名 2024
  const yearMatch = base.match(/(?:^|[\s(\[])(19|20)\d{2}(?:[\s)\]]|$)/);
  if (yearMatch && episode === undefined) {
    year = Number(yearMatch[0].match(/(19|20)\d{2}/)?.[0]);
    title = cleanTitle(base.replace(yearMatch[0], ' '));
  }

  // Season 01 目录未带集号时只提取季
  if (episode === undefined) {
    const seasonOnly = base.match(/\bSeason\s*(\d{1,2})\b/i);
    if (seasonOnly && parentName) season = Number(seasonOnly[1]);
  }

  if (!title) title = cleanTitle(parentName ?? '') || cleanTitle(base);
  if (!title) return null;

  return {
    title,
    year,
    season: season || 1,
    episode,
    kind: episode !== undefined ? 'episode' : 'movie',
    source: 'native',
  };
}

/** 混合解析：自研优先（命中结构即采用），否则交 guessit-js 兜底。 */
export function parseMediaName(fileName: string, parentName?: string): ParsedName {
  const native = parseNative(fileName, parentName);
  if (native && (native.episode !== undefined || native.year !== undefined)) return native;

  try {
    const g = guessit(`${parentName ? parentName + '/' : ''}${fileName}`) as {
      title?: string;
      year?: number;
      season?: number;
      episode?: number;
      type?: string;
    };
    const title = cleanTitle(g.title ?? '') || cleanTitle(fileName.replace(VIDEO_EXT, ''));
    if (!title) throw new Error('no title');
    const episode = g.episode;
    return {
      title,
      year: g.year,
      season: g.season ?? 1,
      episode,
      kind: episode !== undefined || g.type === 'episode' ? 'episode' : 'movie',
      source: 'guessit',
    };
  } catch {
    return {
      title: cleanTitle(fileName.replace(VIDEO_EXT, '')) || fileName,
      season: 1,
      kind: 'movie',
      source: 'unmatched',
    };
  }
}

export { VIDEO_EXT };
