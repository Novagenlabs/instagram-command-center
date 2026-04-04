// ============================================================================
// Local SQLite cache for transcriptions and analysis results
// Prevents re-transcribing reels if a later step fails
// ============================================================================

import Database from 'better-sqlite3';
import { existsSync, mkdirSync } from 'fs';
import path from 'path';

const DB_PATH = path.join(process.cwd(), '.cache', 'icc-cache.db');

let db: Database.Database | null = null;

function getDb(): Database.Database {
  if (db) return db;

  // Ensure .cache directory exists
  const dir = path.dirname(DB_PATH);
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
  }

  db = new Database(DB_PATH);
  db.pragma('journal_mode = WAL');

  // Create tables
  db.exec(`
    CREATE TABLE IF NOT EXISTS transcriptions (
      post_id TEXT PRIMARY KEY,
      username TEXT NOT NULL,
      caption TEXT,
      views INTEGER DEFAULT 0,
      likes INTEGER DEFAULT 0,
      comments INTEGER DEFAULT 0,
      video_url TEXT,
      thumbnail_url TEXT,
      transcript TEXT NOT NULL,
      duration REAL,
      word_count INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_transcriptions_username ON transcriptions(username);

    CREATE TABLE IF NOT EXISTS thumbnail_analyses (
      post_id TEXT PRIMARY KEY,
      username TEXT NOT NULL,
      analysis_json TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_thumbnails_username ON thumbnail_analyses(username);

    CREATE TABLE IF NOT EXISTS profiles (
      username TEXT PRIMARY KEY,
      full_name TEXT,
      followers INTEGER DEFAULT 0,
      post_count INTEGER DEFAULT 0,
      profile_pic_url TEXT,
      fetched_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS analysis_cache (
      username TEXT PRIMARY KEY,
      result_json TEXT NOT NULL,
      post_ids TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now'))
    );
  `);

  // Migrations for existing DBs — add columns that may not exist
  try { db.exec('ALTER TABLE transcriptions ADD COLUMN thumbnail_url TEXT'); } catch { /* already exists */ }

  return db;
}

// ── Transcription Cache ────────────────────────────────────────────────────

export interface CachedTranscription {
  post_id: string;
  username: string;
  caption: string;
  views: number;
  likes: number;
  comments: number;
  video_url: string;
  transcript: string;
  duration: number | null;
  word_count: number;
  created_at: string;
}

export function getCachedTranscription(postId: string): CachedTranscription | null {
  const row = getDb().prepare(
    'SELECT * FROM transcriptions WHERE post_id = ?'
  ).get(postId);
  return (row as CachedTranscription) || null;
}

export function getCachedTranscriptionsForUser(username: string): CachedTranscription[] {
  const rows = getDb().prepare(
    'SELECT * FROM transcriptions WHERE username = ? ORDER BY views DESC'
  ).all(username);
  return rows as CachedTranscription[];
}

export function saveTranscription(data: {
  postId: string;
  username: string;
  caption: string;
  views: number;
  likes: number;
  comments: number;
  videoUrl: string;
  thumbnailUrl?: string;
  transcript: string;
  duration: number | null;
}): void {
  const wordCount = data.transcript.split(/\s+/).filter(Boolean).length;

  getDb().prepare(`
    INSERT INTO transcriptions (post_id, username, caption, views, likes, comments, video_url, thumbnail_url, transcript, duration, word_count, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
    ON CONFLICT(post_id) DO UPDATE SET
      transcript = excluded.transcript,
      duration = excluded.duration,
      word_count = excluded.word_count,
      views = excluded.views,
      likes = excluded.likes,
      comments = excluded.comments,
      thumbnail_url = excluded.thumbnail_url,
      updated_at = datetime('now')
  `).run(
    data.postId,
    data.username,
    data.caption,
    data.views,
    data.likes,
    data.comments,
    data.videoUrl,
    data.thumbnailUrl || null,
    data.transcript,
    data.duration,
    wordCount,
  );
}

// ── Thumbnail Analysis Cache ───────────────────────────────────────────────

export function getCachedThumbnailAnalysis(postId: string): string | null {
  const row = getDb().prepare(
    'SELECT analysis_json FROM thumbnail_analyses WHERE post_id = ?'
  ).get(postId) as { analysis_json: string } | undefined;
  return row?.analysis_json || null;
}

export function saveThumbnailAnalysis(postId: string, username: string, analysisJson: string): void {
  getDb().prepare(`
    INSERT INTO thumbnail_analyses (post_id, username, analysis_json, created_at)
    VALUES (?, ?, ?, datetime('now'))
    ON CONFLICT(post_id) DO UPDATE SET
      analysis_json = excluded.analysis_json,
      created_at = datetime('now')
  `).run(postId, username, analysisJson);
}

// ── Profile Cache ──────────────────────────────────────────────────────────

export interface CachedProfile {
  username: string;
  full_name: string;
  followers: number;
  post_count: number;
  profile_pic_url: string;
  fetched_at: string;
}

export function getCachedProfile(username: string, maxAgeHours: number = 24): CachedProfile | null {
  const row = getDb().prepare(
    'SELECT * FROM profiles WHERE username = ?'
  ).get(username) as CachedProfile | undefined;

  if (!row) return null;

  // Check age
  const age = Date.now() - new Date(row.fetched_at + 'Z').getTime();
  if (age > maxAgeHours * 60 * 60 * 1000) return null;

  return row;
}

export function saveProfile(data: {
  username: string;
  fullName: string;
  followers: number;
  postCount: number;
  profilePicUrl: string;
}): void {
  getDb().prepare(`
    INSERT INTO profiles (username, full_name, followers, post_count, profile_pic_url, fetched_at)
    VALUES (?, ?, ?, ?, ?, datetime('now'))
    ON CONFLICT(username) DO UPDATE SET
      full_name = excluded.full_name,
      followers = excluded.followers,
      post_count = excluded.post_count,
      profile_pic_url = excluded.profile_pic_url,
      fetched_at = datetime('now')
  `).run(data.username, data.fullName, data.followers, data.postCount, data.profilePicUrl);
}

// ── Analysis Cache ─────────────────────────────────────────────────────────

export function getCachedAnalysis(username: string, postIds: string[]): string | null {
  const row = getDb().prepare(
    'SELECT * FROM analysis_cache WHERE username = ?'
  ).get(username) as { result_json: string; post_ids: string } | undefined;

  if (!row) return null;

  // Only return cache if the exact same posts were analyzed
  const cachedIds = JSON.parse(row.post_ids) as string[];
  if (JSON.stringify(cachedIds.sort()) !== JSON.stringify(postIds.sort())) return null;

  return row.result_json;
}

export function saveAnalysisCache(username: string, postIds: string[], resultJson: string): void {
  getDb().prepare(`
    INSERT INTO analysis_cache (username, result_json, post_ids, created_at)
    VALUES (?, ?, ?, datetime('now'))
    ON CONFLICT(username) DO UPDATE SET
      result_json = excluded.result_json,
      post_ids = excluded.post_ids,
      created_at = datetime('now')
  `).run(username, resultJson, JSON.stringify(postIds));
}

// ── Stats ──────────────────────────────────────────────────────────────────

export function getTranscriptionCount(): number {
  const row = getDb().prepare('SELECT COUNT(*) as count FROM transcriptions').get() as { count: number };
  return row.count;
}

export function getUniqueUsernames(): string[] {
  const rows = getDb().prepare(
    'SELECT DISTINCT username FROM transcriptions ORDER BY username'
  ).all() as { username: string }[];
  return rows.map(r => r.username);
}
