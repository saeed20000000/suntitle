// Standalone Vanilla JS with Socket.io & YouTube Player API
let socket = null;
let player = null;
let subtitles = [];
let activeSegmentIndex = -1;
let currentVideoId = '';
let syncInterval = null;

// Connect to Socket.io
try {
  // @ts-ignore
  socket = io();
  setupSocketListeners();
} catch (e) {
  console.warn('Socket.io connection error:', e);
}

function setupSocketListeners() {
  if (!socket) return;

  socket.on('connect', () => {
    console.log('Connected to server via WebSocket');
  });

  socket.on('translate:progress', (data) => {
    updateProgress(data.percent, data.message);
  });

  socket.on('translate:complete', (data) => {
    subtitles = data.subtitles || [];
    currentVideoId = data.videoId;
    updateProgress(100, data.cached ? 'Loaded from SQLite cache!' : 'Translation completed!');
    document.getElementById('translate-btn').disabled = false;
    renderSubtitles();
    loadYouTubeVideo(data.videoId);
    document.getElementById('download-srt-btn').disabled = false;
  });

  socket.on('translate:error', (data) => {
    alert('Error: ' + data.message);
    document.getElementById('translate-btn').disabled = false;
    document.getElementById('progress-container').style.display = 'none';
  });
}

function updateProgress(percent, message) {
  const container = document.getElementById('progress-container');
  const fill = document.getElementById('progress-fill');
  const text = document.getElementById('progress-text');
  const percentText = document.getElementById('progress-percent');

  container.style.display = 'block';
  fill.style.width = `${percent}%`;
  text.textContent = message;
  percentText.textContent = `${percent}%`;
}

function startTranslation() {
  const urlInput = document.getElementById('youtube-url');
  const url = urlInput.value.trim();

  if (!url) {
    alert('Please enter a YouTube video URL.');
    return;
  }

  document.getElementById('translate-btn').disabled = true;
  updateProgress(5, 'Initiating translation workflow...');

  if (socket && socket.connected) {
    socket.emit('translate:start', { url });
  } else {
    // REST API fallback
    fetch('/api/translate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url }),
    })
      .then((res) => res.json())
      .then((data) => {
        if (!data.success) throw new Error(data.error);
        const record = data.data;
        subtitles = record.subtitles;
        currentVideoId = record.videoId;
        updateProgress(100, 'Loaded translated subtitles!');
        renderSubtitles();
        loadYouTubeVideo(record.videoId);
        document.getElementById('translate-btn').disabled = false;
        document.getElementById('download-srt-btn').disabled = false;
      })
      .catch((err) => {
        alert(err.message || 'Translation failed.');
        document.getElementById('translate-btn').disabled = false;
        document.getElementById('progress-container').style.display = 'none';
      });
  }
}

function loadYouTubeVideo(videoId) {
  const container = document.getElementById('video-player-container');
  container.innerHTML = `<div id="yt-player"></div>`;

  if (window.YT && window.YT.Player) {
    initPlayer(videoId);
  } else {
    window.onYouTubeIframeAPIReady = () => initPlayer(videoId);
    const tag = document.createElement('script');
    tag.src = 'https://www.youtube.com/iframe_api';
    document.body.appendChild(tag);
  }
}

function initPlayer(videoId) {
  // @ts-ignore
  player = new YT.Player('yt-player', {
    videoId: videoId,
    playerVars: {
      autoplay: 1,
      modestbranding: 1,
      rel: 0,
    },
    events: {
      onReady: () => {
        startSyncLoop();
      },
      onStateChange: (event) => {
        // @ts-ignore
        if (event.data === YT.PlayerState.PLAYING) {
          startSyncLoop();
        } else {
          stopSyncLoop();
        }
      },
    },
  });
}

function startSyncLoop() {
  stopSyncLoop();
  syncInterval = setInterval(() => {
    if (player && player.getCurrentTime) {
      const currentTime = player.getCurrentTime();
      syncSubtitles(currentTime);
    }
  }, 200);
}

function stopSyncLoop() {
  if (syncInterval) {
    clearInterval(syncInterval);
    syncInterval = null;
  }
}

function syncSubtitles(currentTime) {
  if (!subtitles || subtitles.length === 0) return;

  const foundIndex = subtitles.findIndex(
    (sub) => currentTime >= sub.start && currentTime <= (sub.end || sub.start + sub.duration)
  );

  if (foundIndex !== activeSegmentIndex) {
    activeSegmentIndex = foundIndex;

    const banner = document.getElementById('active-kurdish-subtitle');
    const scrollBox = document.getElementById('subtitles-scroll');

    // Remove active class from previous
    document.querySelectorAll('.subtitle-segment').forEach((el) => el.classList.remove('active'));

    if (foundIndex !== -1) {
      const activeItem = subtitles[foundIndex];
      banner.textContent = activeItem.kurdishText || activeItem.originalText;

      const activeEl = document.getElementById(`sub-${foundIndex}`);
      if (activeEl) {
        activeEl.classList.add('active');
        activeEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    } else {
      banner.textContent = '...';
    }
  }
}

function seekTo(seconds) {
  if (player && player.seekTo) {
    player.seekTo(seconds, true);
    player.playVideo();
  }
}

function renderSubtitles() {
  const scrollBox = document.getElementById('subtitles-scroll');
  scrollBox.innerHTML = '';

  subtitles.forEach((sub, idx) => {
    const el = document.createElement('div');
    el.className = 'subtitle-segment';
    el.id = `sub-${idx}`;
    el.onclick = () => seekTo(sub.start);

    const timeStr = formatTime(sub.start);
    el.innerHTML = `
      <div class="subtitle-time">⏱ ${timeStr}</div>
      <div class="subtitle-kurdish">${sub.kurdishText || '...'}</div>
      <div class="subtitle-original">${sub.originalText || ''}</div>
    `;

    scrollBox.appendChild(el);
  });
}

function formatTime(secs) {
  const m = Math.floor(secs / 60);
  const s = Math.floor(secs % 60);
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

function downloadSrt() {
  if (!currentVideoId) return;
  window.location.href = `/api/srt/${currentVideoId}`;
}

// Bind buttons
document.getElementById('translate-btn').onclick = startTranslation;
document.getElementById('download-srt-btn').onclick = downloadSrt;
