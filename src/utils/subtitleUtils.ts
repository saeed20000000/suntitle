export interface SubtitleItem {
  id: number;
  start: number; // in seconds
  duration: number; // in seconds
  end: number; // in seconds
  originalText: string;
  kurdishText: string;
}

export interface VideoMetadata {
  id: string;
  title: string;
  duration: number; // seconds
  thumbnailUrl?: string;
  author?: string;
}

export interface TranslationRecord {
  videoId: string;
  videoTitle: string;
  videoDuration: number;
  sourceLanguage: string;
  subtitles: SubtitleItem[];
  srtContent: string;
  createdAt: number;
}

/**
 * Extracts YouTube video ID from various URL formats.
 */
export function extractVideoId(url: string): string | null {
  if (!url || typeof url !== 'string') return null;
  const cleanUrl = url.trim();

  // 11 character ID regex
  const patterns = [
    /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=|shorts\/))([\w-]{11})/,
    /^([\w-]{11})$/,
  ];

  for (const pattern of patterns) {
    const match = cleanUrl.match(pattern);
    if (match && match[1]) {
      return match[1];
    }
  }

  return null;
}

/**
 * Formats seconds into human-readable HH:MM:SS or MM:SS.
 */
export function formatTimecode(seconds: number): string {
  if (isNaN(seconds) || seconds < 0) return '00:00';
  const totalSecs = Math.floor(seconds);
  const hrs = Math.floor(totalSecs / 3600);
  const mins = Math.floor((totalSecs % 3600) / 60);
  const secs = totalSecs % 60;

  const pad = (n: number) => n.toString().padStart(2, '0');

  if (hrs > 0) {
    return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
  }
  return `${pad(mins)}:${pad(secs)}`;
}

/**
 * Formats seconds into standard SRT timestamp format: 00:01:23,456
 */
export function formatSrtTimestamp(seconds: number): string {
  if (isNaN(seconds) || seconds < 0) return '00:00:00,000';
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  const ms = Math.floor((seconds % 1) * 1000);

  const pad = (n: number, width = 2) => n.toString().padStart(width, '0');
  return `${pad(hrs)}:${pad(mins)}:${pad(secs)},${pad(ms, 3)}`;
}

/**
 * Formats seconds into WebVTT timestamp format: 00:01:23.456
 */
export function formatVttTimestamp(seconds: number): string {
  return formatSrtTimestamp(seconds).replace(',', '.');
}

/**
 * Returns a copy of subtitles with timestamps shifted by offsetSeconds (clamped >= 0).
 * Positive offset makes subtitles appear EARLIER relative to video time if applied as player offset,
 * or shifts subtitle timestamps directly by `shiftSeconds`.
 */
export function shiftSubtitles(subtitles: SubtitleItem[], shiftSeconds = 0): SubtitleItem[] {
  if (!shiftSeconds || Math.abs(shiftSeconds) < 0.001) return subtitles;
  return subtitles.map((sub) => {
    const start = Math.max(0, Math.round((sub.start + shiftSeconds) * 1000) / 1000);
    const rawEnd = sub.end || sub.start + sub.duration;
    const end = Math.max(start + 0.2, Math.round((rawEnd + shiftSeconds) * 1000) / 1000);
    return {
      ...sub,
      start,
      end,
      duration: Math.round((end - start) * 1000) / 1000,
    };
  });
}

/**
 * Generates an SRT subtitle file string from translated subtitle items.
 */
export function generateSrt(subtitles: SubtitleItem[], shiftSeconds = 0): string {
  const list = shiftSubtitles(subtitles, shiftSeconds);
  return list
    .map((sub, index) => {
      const srtIndex = index + 1;
      const start = formatSrtTimestamp(sub.start);
      const end = formatSrtTimestamp(sub.end || sub.start + sub.duration);
      const text = (sub.kurdishText || sub.originalText || '').trim();
      return `${srtIndex}\n${start} --> ${end}\n${text}\n`;
    })
    .join('\n');
}

/**
 * Generates a WebVTT subtitle file string.
 */
export function generateVtt(subtitles: SubtitleItem[], shiftSeconds = 0): string {
  const list = shiftSubtitles(subtitles, shiftSeconds);
  const body = list
    .map((sub, index) => {
      const srtIndex = index + 1;
      const start = formatVttTimestamp(sub.start);
      const end = formatVttTimestamp(sub.end || sub.start + sub.duration);
      const text = (sub.kurdishText || sub.originalText || '').trim();
      return `${srtIndex}\n${start} --> ${end}\n${text}\n`;
    })
    .join('\n');
  return `WEBVTT\n\n${body}`;
}

/**
 * Splits subtitle items into chunks of a given maximum size.
 */
export function chunkSubtitles<T>(items: T[], maxChunkSize = 25): T[][] {
  if (!items || items.length === 0) return [];
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += maxChunkSize) {
    chunks.push(items.slice(i, i + maxChunkSize));
  }
  return chunks;
}
/**
 * Validates video duration against the maximum allowed limit (e.g., 20 minutes = 1200 seconds).
 */
export function isDurationValid(durationSeconds: number, maxMinutes = 20): { valid: boolean; message?: string } {
  const maxSeconds = maxMinutes * 60;
  if (durationSeconds > maxSeconds) {
    const min = Math.floor(durationSeconds / 60);
    const sec = durationSeconds % 60;
    return {
      valid: false,
      message: `Video length (${min}m ${sec}s) exceeds the ${maxMinutes}-minute maximum limit to save API costs.`,
    };
  }
  return { valid: true };
}


/**
 * Parses time string (MM:SS, HH:MM:SS, or HH:MM:SS,mmm) to seconds.
 */
export function parseTimestampToSeconds(ts: string): number {
  if (!ts) return 0;
  const clean = ts.trim().replace(',', '.');
  const parts = clean.split(':').map(Number);
  if (parts.some(isNaN)) return 0;

  if (parts.length === 3) {
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  } else if (parts.length === 2) {
    return parts[0] * 60 + parts[1];
  } else if (parts.length === 1) {
    return parts[0];
  }
  return 0;
}

/**
 * Parses raw text input into structured SubtitleItem segments.
 * Supports:
 * 1. Standard YouTube transcript copy-paste:
 *    "0:05\nHello world\n0:10\nNext line" or "0:05 Hello world\n0:10 Next line"
 * 2. SRT format: "1\n00:00:01,000 --> 00:00:04,000\nText"
 * 3. WebVTT format: "00:00.000 --> 00:04.000\nText"
 * 4. Plain text / paragraphs (evenly distributed over video duration).
 */
export function parseRawTranscript(rawText: string, videoDuration = 180): SubtitleItem[] {
  if (!rawText || !rawText.trim()) return [];
  const text = rawText.trim();

  // 1. Try SRT / VTT regex
  const srtPattern = /(?:(\d+)\s*\n)?(\d{1,2}:\d{2}(?::\d{2})?[,.]\d{2,3})\s*-->\s*(\d{1,2}:\d{2}(?::\d{2})?[,.]\d{2,3})\s*\n([\s\S]*?)(?=(?:\n\s*\d+\s*\n\d{1,2}:\d{2}|\n\s*\d{1,2}:\d{2}|WEBVTT|$))/g;
  const srtMatches = [...text.matchAll(srtPattern)];

  if (srtMatches.length > 0) {
    return srtMatches.map((m, idx) => {
      const start = parseTimestampToSeconds(m[2]);
      const end = parseTimestampToSeconds(m[3]);
      const dur = Math.max(0.5, end - start);
      const subText = m[4].replace(/<[^>]*>/g, '').trim();
      return {
        id: idx + 1,
        start,
        duration: dur,
        end,
        originalText: subText,
        kurdishText: '',
      };
    });
  }

  // 2. Try YouTube copy-paste transcript
  // Lines matching:
  // "0:05 Hello world" OR "0:05" followed by next line "Hello world"
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  const ytTimestampRegex = /^(\d{1,2}:\d{2}(?::\d{2})?)\s*(.*)$/;
  const parsedItems: { start: number; text: string }[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const match = line.match(ytTimestampRegex);

    if (match) {
      const timeSec = parseTimestampToSeconds(match[1]);
      let content = match[2];

      // If timestamp is on its own line, grab next non-timestamp line
      if (!content && i + 1 < lines.length && !lines[i + 1].match(ytTimestampRegex)) {
        content = lines[i + 1];
        i++;
      }

      if (content) {
        parsedItems.push({ start: timeSec, text: content });
      }
    }
  }

  if (parsedItems.length > 0) {
    return parsedItems.map((item, idx) => {
      const nextItem = parsedItems[idx + 1];
      const duration = nextItem
        ? Math.max(0.8, nextItem.start - item.start)
        : 3.5;
      return {
        id: idx + 1,
        start: item.start,
        duration,
        end: item.start + duration,
        originalText: item.text,
        kurdishText: '',
      };
    });
  }

  // 3. Fallback: Plain sentences or lines
  // Split into sentences or lines
  const sentences = text
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 2);

  if (sentences.length === 0) return [];

  const safeDuration = videoDuration > 0 ? videoDuration : sentences.length * 4;
  const timePerSegment = Math.max(2, safeDuration / sentences.length);

  return sentences.map((sentence, idx) => {
    const start = Math.round(idx * timePerSegment * 10) / 10;
    const dur = Math.round(timePerSegment * 10) / 10;
    return {
      id: idx + 1,
      start,
      duration: dur,
      end: start + dur,
      originalText: sentence,
      kurdishText: '',
    };
  });
}

