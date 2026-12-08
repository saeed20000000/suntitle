import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import { generateSrt, type SubtitleItem, type TranslationRecord } from '../utils/subtitleUtils.ts';

// Ensure data directory exists
const dataDir = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'kurdish_subtitles.db');
const db = new Database(dbPath);

// Enable WAL mode for fast concurrent reads and writes
db.pragma('journal_mode = WAL');

// Initialize translations table
db.exec(`
  CREATE TABLE IF NOT EXISTS translations (
    video_id TEXT PRIMARY KEY,
    video_title TEXT,
    video_duration INTEGER,
    source_language TEXT DEFAULT 'en',
    subtitles_json TEXT NOT NULL,
    srt_content TEXT NOT NULL,
    created_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_translations_created_at ON translations (created_at DESC);
`);

// Keep cache strictly populated with real extracted & translated subtitles.

export function getCachedTranslation(videoId: string): TranslationRecord | null {
  try {
    const stmt = db.prepare('SELECT * FROM translations WHERE video_id = ?');
    const row = stmt.get(videoId) as any;
    if (!row) return null;

    return {
      videoId: row.video_id,
      videoTitle: row.video_title || 'Untitled YouTube Video',
      videoDuration: row.video_duration || 0,
      sourceLanguage: row.source_language || 'en',
      subtitles: JSON.parse(row.subtitles_json) as SubtitleItem[],
      srtContent: row.srt_content,
      createdAt: row.created_at,
    };
  } catch (error) {
    console.error(`[DB Error] getCachedTranslation for ${videoId}:`, error);
    return null;
  }
}

export function saveTranslation(record: TranslationRecord): void {
  try {
    const stmt = db.prepare(`
      INSERT OR REPLACE INTO translations 
      (video_id, video_title, video_duration, source_language, subtitles_json, srt_content, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    stmt.run(
      record.videoId,
      record.videoTitle,
      record.videoDuration,
      record.sourceLanguage || 'en',
      JSON.stringify(record.subtitles),
      record.srtContent,
      record.createdAt || Date.now()
    );
  } catch (error) {
    console.error(`[DB Error] saveTranslation for ${record.videoId}:`, error);
  }
}

export function getCachedTranslationsList(limit = 20): Array<{
  videoId: string;
  videoTitle: string;
  videoDuration: number;
  segmentCount: number;
  createdAt: number;
}> {
  try {
    const stmt = db.prepare(`
      SELECT video_id, video_title, video_duration, subtitles_json, created_at 
      FROM translations 
      ORDER BY created_at DESC 
      LIMIT ?
    `);
    const rows = stmt.all(limit) as any[];
    return rows.map((row) => {
      let segmentCount = 0;
      try {
        const subs = JSON.parse(row.subtitles_json);
        segmentCount = Array.isArray(subs) ? subs.length : 0;
      } catch {
        segmentCount = 0;
      }
      return {
        videoId: row.video_id,
        videoTitle: row.video_title || 'Untitled Video',
        videoDuration: row.video_duration || 0,
        segmentCount,
        createdAt: row.created_at,
      };
    });
  } catch (error) {
    console.error('[DB Error] getCachedTranslationsList:', error);
    return [];
  }
}

export function deleteCachedTranslation(videoId: string): boolean {
  try {
    const stmt = db.prepare('DELETE FROM translations WHERE video_id = ?');
    const result = stmt.run(videoId);
    return result.changes > 0;
  } catch (error) {
    console.error(`[DB Error] deleteCachedTranslation for ${videoId}:`, error);
    return false;
  }
}

export function clearAllCachedTranslations(): void {
  try {
    db.prepare('DELETE FROM translations').run();
  } catch (error) {
    console.error('[DB Error] clearAllCachedTranslations:', error);
  }
}

export { db };
