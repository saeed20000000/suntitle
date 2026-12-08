import { GoogleGenAI, Type } from '@google/genai';
import dotenv from 'dotenv';
import {
  parseTimestampToSeconds,
  type SubtitleItem,
} from '../utils/subtitleUtils.ts';

dotenv.config();

let aiClient: GoogleGenAI | null = null;

function getApiKey(): string | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return apiKey;
}

function getAiClient(): GoogleGenAI | null {
  const key = getApiKey();
  if (!key) return null;
  if (!aiClient) {
    aiClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return aiClient;
}

export interface ChunkTranslationInput {
  id: number;
  text: string;
}

export interface ChunkTranslationOutput {
  id: number;
  kurdishText: string;
}

/**
 * Fast, highly available models to try in cascading order.
 * gemini-4-hydrogen is the default fast text & multimodal model, followed by flash-lite and 3.8-flash.
 */
const TRANSLATION_MODELS = [
  'gemini-3.1-flash-lite',
  'gemini-4-hydrogen',
  'gemini-3.8-flash',
  'gemini-flash-latest',
];

const VIDEO_TRANSCRIPTION_MODELS = [
  'gemini-4-hydrogen',
  'gemini-3.1-flash-lite',
  'gemini-3.8-flash',
];

/**
 * Validates that the translated Kurdish string contains genuine Kurdish/Arabic script.
 */
function isKurdishScript(text: string): boolean {
  if (!text || !text.trim()) return false;
  return /[\u0600-\u06FF]/.test(text);
}

/**
 * Translates a batch of subtitle lines into 100% natural, complete Sorani Kurdish.
 * Preserves the exact segment IDs so timecodes stay 100% synchronized.
 */
export async function translateSubtitleChunk(
  items: ChunkTranslationInput[],
  contextSnippet?: string
): Promise<Map<number, string>> {
  if (!items || items.length === 0) return new Map();

  const ai = getAiClient();
  if (!ai) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }

  const systemInstruction = `You are a master professional translator specializing in audiovisual subtitles. You translate video subtitles into 100% natural, idiomatic Sorani Kurdish (Central Kurdish / کوردیی ناوەندی) using standard Arabic Kurdish alphabet (ئەلفوبێی عەرەبیی کوردی).

CRITICAL STRICT RULES:
1. COMPLETE TRANSLATION: Every single subtitle line MUST be 100% translated into Sorani Kurdish.
2. NO MIXED ENGLISH: Do NOT leave English words inside Kurdish sentences (transliterate or translate proper nouns/terms naturally in Kurdish).
3. NATURAL SPOKEN KURDISH: Sound like fluent contemporary Sorani Kurdish spoken in Kurdistan (Sulaymaniyah / Erbil).
4. PROPER KURDISH LETTERS: Use ێ, ۆ, ڕ, ڵ, ڤ, چ, پ, ژ, گ, ە, وو accurately.
5. EXACT 1-TO-1 ALIGNMENT: Keep each subtitle concise so it fits its exact timecode slot. Return a JSON array with the EXACT same "id" for EVERY input item—never merge, split, or omit any ID.`;

  const prompt = `Translate every single subtitle segment below into 100% Sorani Kurdish. Keep the exact IDs and translate EVERY sentence completely into Kurdish:
${contextSnippet ? `Video Title / Context: ${contextSnippet}\n` : ''}
${JSON.stringify(items, null, 2)}`;

  let lastError: any = null;

  for (const modelName of TRANSLATION_MODELS) {
    try {
      const response = await ai.models.generateContent({
        model: modelName,
        contents: prompt,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: {
                  type: Type.INTEGER,
                  description: 'The exact original subtitle segment ID.',
                },
                kurdishText: {
                  type: Type.STRING,
                  description: 'The complete translated sentence in 100% Sorani Kurdish.',
                },
              },
              required: ['id', 'kurdishText'],
            },
          },
        },
      });

      const rawText = response.text || '[]';
      const parsed: ChunkTranslationOutput[] = JSON.parse(rawText);
      const resultMap = new Map<number, string>();

      let successCount = 0;
      for (const item of parsed) {
        if (item && typeof item.id === 'number' && typeof item.kurdishText === 'string') {
          const kurdish = item.kurdishText.trim();
          if (kurdish) {
            resultMap.set(item.id, kurdish);
            if (isKurdishScript(kurdish)) {
              successCount++;
            }
          }
        }
      }

      if (successCount > 0) {
        return resultMap;
      }
    } catch (err: any) {
      lastError = err;
      console.warn(`[Gemini translation model ${modelName} warning]:`, err?.message || err);
    }
  }

  throw new Error(
    `Gemini translation failed across all models: ${lastError?.message || 'Unknown API error'}`
  );
}

export interface VideoTranscriptionResult {
  subtitles: SubtitleItem[];
  totalDurationSeconds: number;
}

/**
 * Transcribes a real YouTube video directly via Gemini multimodal YouTube URL understanding
 * (fileData.fileUri). This reads the ACTUAL audio stream of the YouTube video on Google's backend
 * without datacenter IP bot-blocks and returns accurate, tightly synced timestamps.
 */
export async function transcribeYouTubeUrlWithGemini(
  videoId: string
): Promise<VideoTranscriptionResult> {
  const ai = getAiClient();
  if (!ai) {
    throw new Error('GEMINI_API_KEY is required for YouTube video transcription.');
  }

  const youtubeUrl = `https://www.youtube.com/watch?v=${videoId}`;

  const prompt = `Listen carefully to the ENTIRE spoken audio track of this YouTube video from start (00:00.0) to the very end, and produce an exact, word-for-word timestamped subtitle transcript.

CRITICAL TIMING & ACCURACY RULES:
1. Transcribe the ACTUAL words spoken in the video—never invent, guess, or paraphrase content.
2. Timestamps MUST match the exact second the speaker starts and stops saying each phrase (to 0.1s precision).
3. Use "MM:SS.d" format (or "HH:MM:SS.d" if >= 1 hour), e.g., "00:00.2", "00:18.6", "02:45.3".
4. Keep each subtitle cue short and natural (1 sentence or phrase, roughly 2 to 6 seconds) so subtitles stay tightly synced with speech.
5. Account for silent intros, music breaks, and pauses accurately—do NOT start at 00:00 if speech starts later (e.g., if music plays until 00:18, the first spoken cue MUST start at 00:18.x).
6. Cover the ENTIRE video to the very last spoken word and report the accurate totalDurationSeconds of the video.`;

  let lastError: any = null;

  for (const modelName of VIDEO_TRANSCRIPTION_MODELS) {
    try {
      const response = await ai.models.generateContent({
        model: modelName,
        contents: [
          {
            fileData: {
              fileUri: youtubeUrl,
            },
          },
          { text: prompt },
        ],
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              totalDurationSeconds: {
                type: Type.NUMBER,
                description: 'Total duration of the video in seconds.',
              },
              segments: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    startTime: {
                      type: Type.STRING,
                      description: 'Exact start timestamp in MM:SS.d format (e.g., 00:04.2).',
                    },
                    endTime: {
                      type: Type.STRING,
                      description: 'Exact end timestamp in MM:SS.d format (e.g., 00:07.8).',
                    },
                    text: {
                      type: Type.STRING,
                      description: 'Exact spoken words for this time segment.',
                    },
                  },
                  required: ['startTime', 'endTime', 'text'],
                },
              },
            },
            required: ['totalDurationSeconds', 'segments'],
          },
        },
      });

      const rawText = response.text || '{}';
      const parsed = JSON.parse(rawText);
      const rawSegments = Array.isArray(parsed.segments) ? parsed.segments : [];

      if (rawSegments.length === 0) {
        throw new Error('Model returned empty transcript segments.');
      }

      const normalized: SubtitleItem[] = [];
      for (const seg of rawSegments) {
        const text = (seg.text || '').trim();
        if (!text) continue;
        const start = Math.max(0, parseTimestampToSeconds(seg.startTime));
        let end = parseTimestampToSeconds(seg.endTime);
        if (end <= start) {
          end = start + 3.0;
        }
        normalized.push({
          id: normalized.length + 1,
          start: Math.round(start * 100) / 100,
          end: Math.round(end * 100) / 100,
          duration: Math.round((end - start) * 100) / 100,
          originalText: text,
          kurdishText: '',
        });
      }

      // Sort chronologically and prevent overlapping cue boundaries
      normalized.sort((a, b) => a.start - b.start);
      for (let i = 0; i < normalized.length; i++) {
        normalized[i].id = i + 1;
        if (i + 1 < normalized.length && normalized[i].end > normalized[i + 1].start) {
          normalized[i].end = Math.max(
            normalized[i].start + 0.3,
            Math.round((normalized[i + 1].start - 0.05) * 100) / 100
          );
          normalized[i].duration = Math.round((normalized[i].end - normalized[i].start) * 100) / 100;
        }
      }

      const lastEnd = normalized.length > 0 ? normalized[normalized.length - 1].end : 0;
      const totalDurationSeconds = Math.max(
        Math.round(Number(parsed.totalDurationSeconds) || 0),
        Math.ceil(lastEnd)
      );

      return {
        subtitles: normalized,
        totalDurationSeconds,
      };
    } catch (err: any) {
      lastError = err;
      console.warn(`[Gemini YouTube URL transcription ${modelName} warning]:`, err?.message || err);
    }
  }

  throw new Error(
    `Failed to transcribe YouTube video directly via Gemini: ${lastError?.message || 'Unavailable video'}`
  );
}
