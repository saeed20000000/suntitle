import express from 'express';
import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import cors from 'cors';
import path from 'path';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { processVideoTranslation, checkVideoCaptions } from './src/server/transcriptionService.ts';
import {
  getCachedTranslation,
  getCachedTranslationsList,
  deleteCachedTranslation,
  clearAllCachedTranslations,
} from './src/server/db.ts';
import { generateSrt, generateVtt, type SubtitleItem } from './src/utils/subtitleUtils.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const server = http.createServer(app);

// Socket.io initialization
const io = new SocketIOServer(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
});

app.use(cors());
app.use(express.json({ limit: '5mb' }));

// Public static files (for standalone Vanilla JS demo or assets)
app.use('/public', express.static(path.join(__dirname, 'public')));

// -----------------------------------------------------------------------------
// REST API Endpoints
// -----------------------------------------------------------------------------

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    geminiKeyConfigured: !!process.env.GEMINI_API_KEY,
    openAiKeyConfigured: !!process.env.OPENAI_API_KEY,
    timestamp: new Date().toISOString(),
  });
});

// Cache list
app.get('/api/cache', (req, res) => {
  try {
    const list = getCachedTranslationsList(30);
    res.json({ success: true, count: list.length, items: list });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error?.message });
  }
});

// Single cache item
app.get('/api/cache/:id', (req, res) => {
  try {
    const cached = getCachedTranslation(req.params.id);
    if (!cached) {
      return res.status(404).json({ success: false, error: 'Video translation not found in cache' });
    }
    res.json({ success: true, data: cached });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error?.message });
  }
});

// Delete single cache item
app.delete('/api/cache/:id', (req, res) => {
  try {
    const deleted = deleteCachedTranslation(req.params.id);
    res.json({ success: true, deleted });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error?.message });
  }
});

// Clear all cache
app.delete('/api/cache', (req, res) => {
  try {
    clearAllCachedTranslations();
    res.json({ success: true, message: 'All cached translations cleared' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error?.message });
  }
});

// Download SRT
app.get('/api/srt/:id', (req, res) => {
  const cached = getCachedTranslation(req.params.id);
  if (!cached) {
    return res.status(404).send('Subtitles not found for this video.');
  }

  const offset = parseFloat(String(req.query.offset || '0')) || 0;
  const srt = Math.abs(offset) >= 0.001
    ? generateSrt(cached.subtitles, offset)
    : (cached.srtContent || generateSrt(cached.subtitles));
  const safeTitle = cached.videoTitle.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 50) || cached.videoId;

  res.setHeader('Content-Type', 'application/x-subrip; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${safeTitle}_sorani_kurdish.srt"`);
  res.send(srt);
});

// Download VTT
app.get('/api/vtt/:id', (req, res) => {
  const cached = getCachedTranslation(req.params.id);
  if (!cached) {
    return res.status(404).send('Subtitles not found for this video.');
  }

  const offset = parseFloat(String(req.query.offset || '0')) || 0;
  const vtt = generateVtt(cached.subtitles, offset);
  const safeTitle = cached.videoTitle.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 50) || cached.videoId;

  res.setHeader('Content-Type', 'text/vtt; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${safeTitle}_sorani_kurdish.vtt"`);
  res.send(vtt);
});

// Check if official YouTube subtitle captions exist first and extract them
app.post('/api/captions/check', async (req, res) => {
  const { url, lang } = req.body;
  if (!url) {
    return res.status(400).json({ success: false, error: 'YouTube video URL is required' });
  }

  try {
    const result = await checkVideoCaptions(url, lang);
    res.json({ success: true, data: result });
  } catch (error: any) {
    res.status(400).json({ success: false, error: error?.message || 'Failed to check captions' });
  }
});

// REST Translate endpoint
app.post('/api/translate', async (req, res) => {
  const { url, transcript, forceRefresh, preExtractedSubtitles, preferredLang } = req.body;
  if (!url) {
    return res.status(400).json({ success: false, error: 'YouTube video URL is required' });
  }

  try {
    const result = await processVideoTranslation(
      url,
      undefined,
      transcript,
      Boolean(forceRefresh),
      Array.isArray(preExtractedSubtitles) ? preExtractedSubtitles : undefined,
      preferredLang
    );
    res.json({ success: true, data: result });
  } catch (error: any) {
    res.status(400).json({ success: false, error: error?.message || 'Translation failed' });
  }
});

// SSE Streaming endpoint for real-time progress without WebSockets
app.get('/api/translate/stream', async (req, res) => {
  const url = req.query.url as string;
  const transcript = req.query.transcript as string | undefined;
  const forceRefresh = req.query.forceRefresh === 'true';
  if (!url) {
    return res.status(400).send('URL query parameter required');
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  const sendEvent = (event: string, data: any) => {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  };

  try {
    await processVideoTranslation(
      url,
      (progress) => {
        sendEvent('progress', progress);
      },
      transcript,
      forceRefresh
    );
    sendEvent('done', { success: true });
    res.end();
  } catch (err: any) {
    sendEvent('error', { message: err?.message || 'Processing failed' });
    res.end();
  }
});

// -----------------------------------------------------------------------------
// Socket.io WebSockets
// -----------------------------------------------------------------------------
io.on('connection', (socket) => {
  console.log(`[Socket.io] Client connected: ${socket.id}`);

  socket.on(
    'translate:start',
    async (payload: {
      url: string;
      transcript?: string;
      forceRefresh?: boolean;
      preExtractedSubtitles?: SubtitleItem[];
      preferredLang?: string;
    }) => {
      const { url, transcript, forceRefresh, preExtractedSubtitles, preferredLang } = payload;
      if (!url) {
        socket.emit('translate:error', { message: 'Please provide a valid YouTube URL.' });
        return;
      }

      let wasCached = false;

      try {
        const result = await processVideoTranslation(
          url,
          (progress) => {
            if (progress.cached) wasCached = true;
            socket.emit('translate:progress', progress);
          },
          transcript,
          Boolean(forceRefresh),
          Array.isArray(preExtractedSubtitles) ? preExtractedSubtitles : undefined,
          preferredLang
        );

        socket.emit('translate:complete', {
          videoId: result.videoId,
          title: result.videoTitle,
          duration: result.videoDuration,
          subtitles: result.subtitles,
          srt: result.srtContent,
          cached: wasCached,
        });
      } catch (error: any) {
        socket.emit('translate:error', {
          message: error?.message || 'An unexpected error occurred during processing.',
        });
      }
    }
  );

  socket.on('disconnect', () => {
    console.log(`[Socket.io] Client disconnected: ${socket.id}`);
  });
});

// -----------------------------------------------------------------------------
// Vite Middlewares (Dev) or Static dist (Prod)
// -----------------------------------------------------------------------------
async function setupViteOrStatic() {
  const isDev = process.env.NODE_ENV !== 'production';

  if (isDev) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }
}

const PORT = parseInt(process.env.PORT || '3000', 10);

setupViteOrStatic().then(() => {
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Kurdish YouTube Subtitle Translator listening on http://0.0.0.0:${PORT}`);
  });
});
