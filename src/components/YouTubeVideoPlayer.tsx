import React, { useEffect, useRef, useState } from 'react';
import { SubtitleItem, formatTimecode } from '../utils/subtitleUtils.ts';
import { Play, Eye, EyeOff, RotateCcw, Minus, Plus, Maximize, Minimize } from 'lucide-react';

interface YouTubeVideoPlayerProps {
  videoId: string;
  videoTitle: string;
  subtitles: SubtitleItem[];
  currentTime: number;
  onTimeUpdate: (time: number) => void;
  activeSubtitle: SubtitleItem | null;
  fontSize: 'sm' | 'md' | 'lg' | 'xl';
  setFontSize: (size: 'sm' | 'md' | 'lg' | 'xl') => void;
  showOriginalOverlay: boolean;
  setShowOriginalOverlay: (show: boolean) => void;
  syncOffset: number;
  setSyncOffset: (offset: number) => void;
  playerRef: React.MutableRefObject<any>;
}

declare global {
  interface Window {
    YT: any;
    onYouTubeIframeAPIReady: () => void;
  }
}

export const YouTubeVideoPlayer: React.FC<YouTubeVideoPlayerProps> = ({
  videoId,
  videoTitle,
  currentTime,
  onTimeUpdate,
  activeSubtitle,
  fontSize,
  setFontSize,
  showOriginalOverlay,
  setShowOriginalOverlay,
  syncOffset,
  setSyncOffset,
  playerRef,
}) => {
  const fullscreenContainerRef = useRef<HTMLDivElement>(null);
  const syncTimerRef = useRef<any>(null);
  const onTimeUpdateRef = useRef(onTimeUpdate);
  onTimeUpdateRef.current = onTimeUpdate;

  const [isPlaying, setIsPlaying] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isNativeFullscreen, setIsNativeFullscreen] = useState(false);
  const [thumbSrc, setThumbSrc] = useState(`https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg`);

  useEffect(() => {
    setIsPlaying(false);
    setHasStarted(false);
    setIsReady(false);
    setThumbSrc(`https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg`);
  }, [videoId]);

  // Listen for native fullscreen exit (e.g. pressing Esc in native fullscreen)
  useEffect(() => {
    const handleFsChange = () => {
      const fsEl =
        document.fullscreenElement || (document as any).webkitFullscreenElement;
      const active = fsEl === fullscreenContainerRef.current;
      setIsNativeFullscreen(active);
      if (!active) {
        setIsFullscreen(false);
      }
    };

    document.addEventListener('fullscreenchange', handleFsChange);
    document.addEventListener('webkitfullscreenchange', handleFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFsChange);
      document.removeEventListener('webkitfullscreenchange', handleFsChange);
    };
  }, []);

  // Keyboard shortcuts while in fullscreen (Escape exits viewport fullscreen, Space toggles play/pause)
  useEffect(() => {
    if (!isFullscreen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isNativeFullscreen) {
        setIsFullscreen(false);
      } else if (e.key === ' ' || e.code === 'Space') {
        e.preventDefault();
        if (playerRef.current) {
          if (isPlaying) {
            playerRef.current.pauseVideo?.();
          } else {
            setHasStarted(true);
            playerRef.current.playVideo?.();
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isFullscreen, isNativeFullscreen, isPlaying, playerRef]);

  useEffect(() => {
    let isMounted = true;

    const disableBuiltInCaptions = (target: any) => {
      try {
        target?.unloadModule?.('captions');
        target?.unloadModule?.('cc');
      } catch {
        // Ignore if caption module is not loaded
      }
    };

    const syncNow = () => {
      if (playerRef.current && typeof playerRef.current.getCurrentTime === 'function') {
        const time = playerRef.current.getCurrentTime();
        if (typeof time === 'number' && !isNaN(time)) {
          onTimeUpdateRef.current(time);
        }
      }
    };

    const startTimer = (intervalMs = 100) => {
      if (syncTimerRef.current) clearInterval(syncTimerRef.current);
      syncTimerRef.current = setInterval(syncNow, intervalMs);
    };

    const stopTimer = () => {
      if (syncTimerRef.current) {
        clearInterval(syncTimerRef.current);
        syncTimerRef.current = null;
      }
    };

    const createPlayer = () => {
      if (!isMounted || !window.YT || !window.YT.Player) return;

      if (playerRef.current && typeof playerRef.current.destroy === 'function') {
        playerRef.current.destroy();
      }

      playerRef.current = new window.YT.Player('yt-iframe-player', {
        videoId,
        playerVars: {
          autoplay: 0,
          controls: 0,
          disablekb: 1,
          fs: 0,
          iv_load_policy: 3,
          cc_load_policy: 0,
          modestbranding: 1,
          rel: 0,
          playsinline: 1,
        },
        events: {
          onReady: (event: any) => {
            if (!isMounted) return;
            disableBuiltInCaptions(event.target);
            setIsReady(true);
            syncNow();
            startTimer(250);
          },
          onApiChange: (event: any) => {
            disableBuiltInCaptions(event.target);
          },
          onStateChange: (event: any) => {
            if (!isMounted) return;
            syncNow();
            if (event.data === window.YT.PlayerState.PLAYING) {
              disableBuiltInCaptions(event.target);
              setHasStarted(true);
              setIsPlaying(true);
              startTimer(100);
            } else if (event.data === window.YT.PlayerState.ENDED) {
              setIsPlaying(false);
              setHasStarted(false);
              startTimer(300);
            } else {
              setIsPlaying(false);
              startTimer(250);
            }
          },
        },
      });
    };

    if (window.YT && window.YT.Player) {
      createPlayer();
    } else {
      window.onYouTubeIframeAPIReady = () => {
        createPlayer();
      };
      if (!document.getElementById('yt-api-script')) {
        const tag = document.createElement('script');
        tag.id = 'yt-api-script';
        tag.src = 'https://www.youtube.com/iframe_api';
        document.body.appendChild(tag);
      }
    }

    return () => {
      isMounted = false;
      stopTimer();
    };
  }, [videoId]);

  const handleTogglePlay = () => {
    if (!playerRef.current) return;
    if (isPlaying) {
      if (typeof playerRef.current.pauseVideo === 'function') {
        playerRef.current.pauseVideo();
      }
    } else {
      setHasStarted(true);
      if (typeof playerRef.current.playVideo === 'function') {
        playerRef.current.playVideo();
      }
    }
  };

  const handleToggleFullscreen = async (e?: React.MouseEvent) => {
    e?.stopPropagation();
    const container = fullscreenContainerRef.current;

    if (isFullscreen) {
      if (document.fullscreenElement || (document as any).webkitFullscreenElement) {
        try {
          if (document.exitFullscreen) {
            await document.exitFullscreen();
          } else if ((document as any).webkitExitFullscreen) {
            await (document as any).webkitExitFullscreen();
          }
        } catch {
          // Ignore and exit viewport fullscreen
        }
      }
      setIsNativeFullscreen(false);
      setIsFullscreen(false);
      return;
    }

    // Enter fullscreen: try native browser Fullscreen API first, fall back cleanly to viewport fullscreen
    setIsFullscreen(true);
    if (container) {
      try {
        if (container.requestFullscreen) {
          await container.requestFullscreen();
          setIsNativeFullscreen(true);
        } else if ((container as any).webkitRequestFullscreen) {
          await (container as any).webkitRequestFullscreen();
          setIsNativeFullscreen(true);
        }
      } catch {
        // Iframe sandbox or browser blocked native fullscreen -> keep viewport fullscreen active
        setIsNativeFullscreen(false);
      }
    }
  };

  const adjustOffset = (delta: number) => {
    const next = Math.round((syncOffset + delta) * 100) / 100;
    setSyncOffset(next);
  };

  const fontSizeClasses = {
    sm: 'text-base sm:text-lg',
    md: 'text-lg sm:text-xl',
    lg: 'text-xl sm:text-2xl',
    xl: 'text-2xl sm:text-3xl',
  };

  const fullscreenFontSizeClasses = {
    sm: 'text-lg sm:text-2xl',
    md: 'text-xl sm:text-3xl',
    lg: 'text-2xl sm:text-4xl',
    xl: 'text-3xl sm:text-5xl',
  };

  return (
    <div className="flex flex-col space-y-3">
      {/* Clean Distraction-Free Video Container (Supports Fullscreen with Bottom Sorani Subtitles) */}
      <div
        ref={fullscreenContainerRef}
        className={
          isFullscreen
            ? 'fixed inset-0 z-50 w-screen h-screen bg-black flex items-center justify-center overflow-hidden select-none group'
            : 'relative aspect-video w-full bg-black rounded-xl overflow-hidden border border-slate-800 shadow-2xl select-none group'
        }
      >
        {/* Inner 16:9 Stage (fills screen cleanly in fullscreen while keeping 16:9 chrome clipping exact) */}
        <div
          className={
            isFullscreen
              ? 'relative w-full max-h-screen aspect-video overflow-hidden bg-black'
              : 'relative w-full h-full overflow-hidden'
          }
        >
          {/* Oversized 300% tall YouTube iframe vertically centers the uncropped 16:9 video
              while clipping all YouTube top/bottom chrome (title, icons, More Videos, logo) outside the frame */}
          <div className="absolute inset-x-0 -top-[100%] h-[300%] w-full pointer-events-none">
            <div id="yt-iframe-player" className="w-full h-full" />
          </div>

          {/* Clean poster cover before playback starts (hides YouTube's initial red button & overlays) */}
          {!hasStarted && (
            <img
              src={thumbSrc}
              alt={videoTitle}
              onError={() => {
                if (thumbSrc.includes('maxresdefault')) {
                  setThumbSrc(`https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`);
                }
              }}
              className="absolute inset-0 w-full h-full object-cover pointer-events-none"
            />
          )}
        </div>

        {/* Transparent click surface + Centered Play Button ONLY */}
        <button
          type="button"
          onClick={handleTogglePlay}
          aria-label={isPlaying ? 'Pause video' : 'Play video'}
          className="absolute inset-0 z-10 w-full h-full flex items-center justify-center cursor-pointer bg-transparent focus:outline-none"
        >
          {!isPlaying && (
            <span
              className={`w-16 h-16 sm:w-20 sm:h-20 rounded-full flex items-center justify-center bg-black/65 hover:bg-amber-500 text-white hover:text-slate-950 backdrop-blur-sm border border-white/25 shadow-2xl transition-all duration-200 hover:scale-105 ${
                isReady || !hasStarted ? 'opacity-100' : 'opacity-80'
              }`}
            >
              <Play className="w-8 h-8 sm:w-9 sm:h-9 fill-current ml-1" />
            </span>
          )}
        </button>

        {/* Fullscreen Bottom Sorani Kurdish Subtitle Overlay */}
        {isFullscreen && activeSubtitle && (
          <div className="absolute bottom-6 sm:bottom-10 inset-x-4 sm:inset-x-12 z-20 pointer-events-none flex justify-center">
            <div className="bg-black/80 backdrop-blur-md border border-amber-400/25 rounded-xl px-5 sm:px-8 py-2.5 sm:py-3.5 shadow-2xl max-w-4xl text-center space-y-1">
              <p
                className={`font-kurdish font-bold text-amber-300 leading-relaxed tracking-normal drop-shadow ${fullscreenFontSizeClasses[fontSize]}`}
              >
                {activeSubtitle.kurdishText || activeSubtitle.originalText}
              </p>
              {showOriginalOverlay && activeSubtitle.originalText && (
                <p className="text-xs sm:text-base text-slate-300/90 font-normal leading-snug">
                  {activeSubtitle.originalText}
                </p>
              )}
            </div>
          </div>
        )}

        {/* Single Minimal Fullscreen / Exit Fullscreen Button */}
        <button
          type="button"
          onClick={handleToggleFullscreen}
          aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
          title={isFullscreen ? 'Exit Fullscreen (Esc)' : 'Fullscreen with Kurdish Subtitles'}
          className={`absolute bottom-3 right-3 z-30 p-2 rounded-lg bg-black/60 hover:bg-amber-500 text-white hover:text-slate-950 backdrop-blur-sm border border-white/20 shadow-lg transition-all duration-200 cursor-pointer ${
            isPlaying ? 'opacity-0 group-hover:opacity-100 focus:opacity-100' : 'opacity-95'
          }`}
        >
          {isFullscreen ? <Minimize className="w-4 h-4 sm:w-5 sm:h-5" /> : <Maximize className="w-4 h-4 sm:w-5 sm:h-5" />}
        </button>
      </div>

      {/* Synchronized Sorani Kurdish Subtitle Stage Banner */}
      <div className="relative p-4 sm:p-5 bg-gradient-to-b from-slate-900 to-slate-950 border border-amber-500/30 rounded-xl shadow-lg flex flex-col justify-center min-h-[104px] transition-all">
        {/* Top bar controls for subtitle overlay */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 mb-2 border-b border-slate-800/80 pb-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-mono-numbers text-amber-400/90 font-medium shrink-0">
              ⏱ {formatTimecode(currentTime)}
            </span>
            <span className="text-slate-600">·</span>
            <span className="text-slate-400 truncate max-w-[180px] sm:max-w-[220px]">{videoTitle}</span>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Sync Offset Control (-0.5s / 0.0s / +0.5s) */}
            <div
              className="flex items-center bg-slate-800/80 rounded-md p-0.5 border border-slate-700/60"
              title="Adjust subtitle timing offset (seconds)"
            >
              <button
                onClick={() => adjustOffset(-0.5)}
                className="px-1.5 py-0.5 text-slate-300 hover:text-white hover:bg-slate-700 rounded transition-colors cursor-pointer"
                title="Show subtitles 0.5s earlier"
              >
                <Minus className="w-3 h-3" />
              </button>
              <button
                onClick={() => setSyncOffset(0)}
                className={`px-1.5 py-0.5 text-[10px] font-mono-numbers font-semibold rounded transition-colors cursor-pointer ${
                  syncOffset !== 0 ? 'text-amber-300' : 'text-slate-400'
                }`}
                title="Click to reset sync offset to 0.0s"
              >
                {syncOffset > 0 ? `+${syncOffset.toFixed(1)}s` : `${syncOffset.toFixed(1)}s`}
              </button>
              <button
                onClick={() => adjustOffset(0.5)}
                className="px-1.5 py-0.5 text-slate-300 hover:text-white hover:bg-slate-700 rounded transition-colors cursor-pointer"
                title="Delay subtitles by 0.5s"
              >
                <Plus className="w-3 h-3" />
              </button>
              {syncOffset !== 0 && (
                <button
                  onClick={() => setSyncOffset(0)}
                  className="px-1 py-0.5 text-amber-400 hover:text-amber-200 transition-colors cursor-pointer"
                  title="Reset sync offset"
                >
                  <RotateCcw className="w-3 h-3" />
                </button>
              )}
            </div>

            {/* Font size toggle */}
            <div className="flex items-center bg-slate-800/80 rounded-md p-0.5 border border-slate-700/60">
              {(['sm', 'md', 'lg', 'xl'] as const).map((size) => (
                <button
                  key={size}
                  onClick={() => setFontSize(size)}
                  className={`px-1.5 py-0.5 text-[10px] uppercase font-bold rounded transition-colors cursor-pointer ${
                    fontSize === size
                      ? 'bg-amber-500 text-slate-950'
                      : 'text-slate-400 hover:text-white'
                  }`}
                  title={`Subtitle size: ${size}`}
                >
                  {size}
                </button>
              ))}
            </div>

            {/* Original English toggle */}
            <button
              onClick={() => setShowOriginalOverlay(!showOriginalOverlay)}
              className={`p-1 rounded-md text-xs border transition-colors cursor-pointer flex items-center gap-1 ${
                showOriginalOverlay
                  ? 'bg-slate-800 text-amber-300 border-amber-500/30'
                  : 'text-slate-400 hover:text-white border-transparent'
              }`}
              title="Toggle dual original text display"
            >
              {showOriginalOverlay ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline text-[11px]">Original</span>
            </button>

            {/* Quick Fullscreen button */}
            <button
              onClick={handleToggleFullscreen}
              className="p-1 px-1.5 rounded-md text-xs bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700 hover:border-amber-500/40 transition-colors cursor-pointer flex items-center gap-1"
              title="Watch fullscreen with Kurdish subtitles"
            >
              <Maximize className="w-3.5 h-3.5" />
              <span className="hidden sm:inline text-[11px]">Full</span>
            </button>
          </div>
        </div>

        {/* Active Sorani Kurdish Subtitle Line */}
        <div className="text-center px-2 py-1">
          {activeSubtitle ? (
            <div className="space-y-1">
              <p
                className={`font-kurdish font-bold text-amber-300 tracking-normal leading-relaxed ${fontSizeClasses[fontSize]} transition-all`}
              >
                {activeSubtitle.kurdishText || activeSubtitle.originalText}
              </p>
              {showOriginalOverlay && activeSubtitle.originalText && (
                <p className="text-xs sm:text-sm text-slate-400/90 font-normal leading-snug">
                  {activeSubtitle.originalText}
                </p>
              )}
            </div>
          ) : (
            <p className="font-kurdish text-slate-600 text-base py-1">
              [چاوەڕوانی ژێرنووسی پەیوەندیدار لە کاتی پەخشکردندا...]
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
