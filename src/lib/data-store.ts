// ============================================================================
// Client-side data store
// Manages fetching real data vs falling back to mock data
// Supports both Meta Graph API and RapidAPI scrapers
// ============================================================================

import { InstagramPost } from '@/types/instagram';
import { MOCK_POSTS } from './mock-data';

const STORAGE_KEYS = {
  settings: 'icc-settings',
  cachedPosts: 'icc-cached-posts',
  cachedAt: 'icc-cached-at',
  accountInfo: 'icc-account-info',
  transcripts: 'icc-transcripts',
} as const;

export interface ICCSettings {
  // Data source
  dataSource: 'live' | 'mock';
  apiSource: 'rapidapi' | 'meta'; // Which API to use for live data

  // RapidAPI settings
  igUsername: string;
  rapidApiKey: string;
  rapidApiProvider: string;

  // Meta Graph API settings (optional, for later)
  igUserId: string;
  accessToken: string;

  // AI settings
  aiProvider: 'anthropic' | 'openrouter';
  aiApiKey: string;

  // Transcription
  openaiApiKey: string;
}

export interface AccountInfo {
  username: string;
  name: string;
  followers_count: number;
  follows_count: number;
  media_count: number;
  profile_picture_url?: string;
}

const DEFAULT_SETTINGS: ICCSettings = {
  dataSource: 'mock',
  apiSource: 'rapidapi',
  igUsername: '',
  rapidApiKey: '',
  rapidApiProvider: 'instagram-looter2',
  igUserId: '',
  accessToken: '',
  aiProvider: 'openrouter',
  aiApiKey: '',
  openaiApiKey: '',
};

// ── Settings ────────────────────────────────────────────────────────────────

export function getSettings(): ICCSettings {
  if (typeof window === 'undefined') return DEFAULT_SETTINGS;
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.settings);
    return raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: ICCSettings): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
}

// ── Account Info ────────────────────────────────────────────────────────────

export function getCachedAccountInfo(): AccountInfo | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.accountInfo);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function cacheAccountInfo(info: AccountInfo): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEYS.accountInfo, JSON.stringify(info));
}

// ── Post Data ───────────────────────────────────────────────────────────────

export function getCachedPosts(): { posts: InstagramPost[]; cachedAt: string } | null {
  if (typeof window === 'undefined') return null;
  try {
    const postsRaw = localStorage.getItem(STORAGE_KEYS.cachedPosts);
    const cachedAt = localStorage.getItem(STORAGE_KEYS.cachedAt);
    if (postsRaw && cachedAt) {
      return { posts: JSON.parse(postsRaw), cachedAt };
    }
    return null;
  } catch {
    return null;
  }
}

export function cachePosts(posts: InstagramPost[]): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEYS.cachedPosts, JSON.stringify(posts));
  localStorage.setItem(STORAGE_KEYS.cachedAt, new Date().toISOString());
}

export function clearCache(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(STORAGE_KEYS.cachedPosts);
  localStorage.removeItem(STORAGE_KEYS.cachedAt);
  localStorage.removeItem(STORAGE_KEYS.accountInfo);
}

// ── Transcription Cache ─────────────────────────────────────────────────────

function getTranscriptStore(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.transcripts);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function getCachedTranscript(postId: string): string | null {
  return getTranscriptStore()[postId] || null;
}

export function cacheTranscript(postId: string, text: string): void {
  if (typeof window === 'undefined') return;
  const store = getTranscriptStore();
  store[postId] = text;
  localStorage.setItem(STORAGE_KEYS.transcripts, JSON.stringify(store));
}

export function getAllCachedTranscripts(): Record<string, string> {
  return getTranscriptStore();
}

export function clearTranscripts(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(STORAGE_KEYS.transcripts);
}

// ── Fetch via RapidAPI ──────────────────────────────────────────────────────

async function fetchRapidApiPosts(settings: ICCSettings): Promise<InstagramPost[]> {
  const res = await fetch('/api/instagram', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      source: 'rapidapi',
      action: 'posts',
      username: settings.igUsername,
      rapidApiKey: settings.rapidApiKey,
      provider: settings.rapidApiProvider,
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Failed to fetch' }));
    throw new Error(err.error || 'Failed to fetch posts from RapidAPI');
  }

  const data = await res.json();
  return data.posts;
}

export async function fetchRapidApiProfile(settings: ICCSettings): Promise<AccountInfo> {
  const res = await fetch('/api/instagram', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      source: 'rapidapi',
      action: 'profile',
      username: settings.igUsername,
      rapidApiKey: settings.rapidApiKey,
      provider: settings.rapidApiProvider,
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Failed to fetch' }));
    throw new Error(err.error || 'Failed to fetch profile');
  }

  const data = await res.json();
  return {
    username: data.username,
    name: data.fullName,
    followers_count: data.followers,
    follows_count: data.following,
    media_count: data.postCount,
    profile_picture_url: data.profilePicUrl,
  };
}

export async function testRapidApi(settings: ICCSettings): Promise<{ success: boolean; username?: string; followers?: number; error?: string }> {
  const res = await fetch('/api/instagram', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      source: 'rapidapi',
      action: 'test',
      username: settings.igUsername,
      rapidApiKey: settings.rapidApiKey,
      provider: settings.rapidApiProvider,
    }),
  });

  return res.json();
}

// ── Fetch via Meta Graph API ────────────────────────────────────────────────

async function fetchMetaPosts(settings: ICCSettings): Promise<InstagramPost[]> {
  const res = await fetch('/api/instagram', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      action: 'posts',
      igUserId: settings.igUserId,
      accessToken: settings.accessToken,
      limit: 50,
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Failed to fetch' }));
    throw new Error(err.error || 'Failed to fetch posts');
  }

  const data = await res.json();
  return data.posts;
}

export async function fetchMetaAccountInfo(settings: ICCSettings): Promise<AccountInfo> {
  const res = await fetch('/api/instagram', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      action: 'account',
      igUserId: settings.igUserId,
      accessToken: settings.accessToken,
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Failed to fetch' }));
    throw new Error(err.error || 'Failed to fetch account info');
  }

  return res.json();
}

// ── Main Data Loader ────────────────────────────────────────────────────────

export async function loadPosts(forceRefresh: boolean = false): Promise<{
  posts: InstagramPost[];
  source: 'live' | 'cache' | 'mock';
  cachedAt?: string;
  error?: string;
}> {
  const settings = getSettings();

  // If data source is mock, return mock data
  if (settings.dataSource === 'mock') {
    return { posts: MOCK_POSTS, source: 'mock' };
  }

  // Check if we have the right credentials for the selected API source
  const hasRapidApiCreds = settings.igUsername && settings.rapidApiKey;
  const hasMetaCreds = settings.igUserId && settings.accessToken;

  if (settings.apiSource === 'rapidapi' && !hasRapidApiCreds) {
    return { posts: MOCK_POSTS, source: 'mock', error: 'RapidAPI credentials not set — go to Settings' };
  }
  if (settings.apiSource === 'meta' && !hasMetaCreds) {
    return { posts: MOCK_POSTS, source: 'mock', error: 'Meta API credentials not set — go to Settings' };
  }

  // Check cache first (unless force refresh)
  if (!forceRefresh) {
    const cached = getCachedPosts();
    if (cached) {
      const cacheAge = Date.now() - new Date(cached.cachedAt).getTime();
      if (cacheAge < 60 * 60 * 1000) {
        return { posts: cached.posts, source: 'cache', cachedAt: cached.cachedAt };
      }
    }
  }

  // Fetch live data
  try {
    const posts = settings.apiSource === 'rapidapi'
      ? await fetchRapidApiPosts(settings)
      : await fetchMetaPosts(settings);

    cachePosts(posts);
    return { posts, source: 'live', cachedAt: new Date().toISOString() };
  } catch (err: unknown) {
    const cached = getCachedPosts();
    const message = err instanceof Error ? err.message : 'Unknown error';
    if (cached) {
      return { posts: cached.posts, source: 'cache', cachedAt: cached.cachedAt, error: message };
    }
    return { posts: MOCK_POSTS, source: 'mock', error: message };
  }
}
