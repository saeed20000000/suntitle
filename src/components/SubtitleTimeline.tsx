import React, { useState, useEffect, useRef } from 'react';
import { SubtitleItem, formatTimecode } from '../utils/subtitleUtils.ts';
import {
  Download,
  Search,
  Copy,
  Check,
  FileText,
  Clock,
  RefreshCw,
  Minimize2,
  Maximize2,
} from 'lucide-react';

interface SubtitleTimelineProps {
  videoId: string;
  videoTitle: string;
  subtitles: SubtitleItem[];
  currentTime: number;
  syncOffset: number;
  onSeek: (seconds: number) => void;
  onRefresh: () => void;
  isLoading: boolean;
  activeSubtitleId: number | null;
  isMinimized: boolean;
  onToggleMinimize: () => void;
}

export const SubtitleTimeline: React.FC<SubtitleTimelineProps> = ({
  videoId,
  subtitles,
  syncOffset,
  onSeek,
  onRefresh,
  isLoading,
  activeSubtitleId,
  isMinimized,
  onToggleMinimize,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [copiedAll, setCopiedAll] = useState(false);
  const [copiedItemId, setCopiedItemId] = useState<number | null>(null);
  const [autoScroll, setAutoScroll] = useState(true);
  const activeItemRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Auto-scroll the active subtitle into view
  useEffect(() => {
    if (!isMinimized && autoScroll && activeItemRef.current && scrollContainerRef.current) {
      activeItemRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
      });
    }
  }, [activeSubtitleId, autoScroll, isMinimized]);

  const filteredSubtitles = subtitles.filter((item) => {
    if (!searchTerm.trim()) return true;
    const q = searchTerm.toLowerCase();
    return (
      (item.kurdishText && item.kurdishText.toLowerCase().includes(q)) ||
      (item.originalText && item.originalText.toLowerCase().includes(q))
    );
  });

  const handleCopyAll = () => {
    const fullText = subtitles
      .map((s) => `[${formatTimecode(Math.max(0, s.start + syncOffset))}] ${s.kurdishText || s.originalText}`)
      .join('\n');
    navigator.clipboard.writeText(fullText);
    setCopiedAll(true);
    setTimeout(() => setCopiedAll(false), 2000);
  };

  const handleCopyItem = (e: React.MouseEvent, text: string, id: number) => {
    e.stopPropagation();
    navigator.clipboard.writeText(text);
    setCopiedItemId(id);
    setTimeout(() => setCopiedItemId(null), 1500);
  };

  const offsetQuery = Math.abs(syncOffset) >= 0.001 ? `?offset=${encodeURIComponent(syncOffset)}` : '';

  const handleDownloadSrt = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    window.location.href = `/api/srt/${videoId}${offsetQuery}`;
  };

  const handleDownloadVtt = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    window.location.href = `/api/vtt/${videoId}${offsetQuery}`;
  };

  if (isMinimized) {
    return (
      <div
        onClick={onToggleMinimize}
        className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-slate-900 hover:bg-slate-900/80 border border-slate-800 hover:border-amber-500/40 rounded-xl shadow-lg transition-all cursor-pointer"
      >
        <div className="flex items-center gap-2.5">
          <span className="w-2 h-2 rounded-full bg-amber-400" />
          <span className="font-semibold text-sm text-slate-100">Sorani Subtitles</span>
          <span className="text-xs px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 font-mono-numbers">
            {subtitles.length} lines
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleDownloadSrt}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
            title="Download .SRT"
          >
            <Download className="w-3.5 h-3.5" />
            <span>.SRT</span>
          </button>

          <button
            onClick={(e) => {
              e.stopPropagation();
              onToggleMinimize();
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-amber-300 text-xs font-semibold rounded-lg transition-colors cursor-pointer border border-amber-500/30"
            title="Expand subtitles list"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            <span className="font-kurdish">کردنەوە</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-[560px] bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-xl">
      {/* Panel Header */}
      <div className="p-3.5 border-b border-slate-800 bg-slate-950/50 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-sm text-slate-100 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-amber-400" />
            <span>Sorani Subtitles</span>
          </span>
          <span className="text-xs px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 font-mono-numbers">
            {subtitles.length} lines
          </span>
        </div>

        {/* Action Buttons: Download SRT, VTT, Copy, Re-sync, Minimize */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            onClick={handleDownloadSrt}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold rounded-lg transition-colors cursor-pointer shadow-sm"
            title="Download standard .SRT subtitle file for VLC, YouTube, or Premiere"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download .SRT</span>
          </button>

          <button
            onClick={handleDownloadVtt}
            className="flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium rounded-lg transition-colors cursor-pointer border border-slate-700"
            title="Download WebVTT (.vtt)"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>.VTT</span>
          </button>

          <button
            onClick={handleCopyAll}
            className="flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium rounded-lg transition-colors cursor-pointer border border-slate-700"
            title="Copy all Kurdish subtitles to clipboard"
          >
            {copiedAll ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedAll ? 'Copied!' : 'Copy'}</span>
          </button>

          <button
            onClick={onRefresh}
            disabled={isLoading}
            className="flex items-center gap-1 px-2 py-1.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-300 text-xs font-medium rounded-lg transition-colors cursor-pointer border border-slate-700"
            title="Re-extract exact timestamps and re-translate fresh"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          </button>

          <button
            onClick={onToggleMinimize}
            className="flex items-center gap-1 px-2 py-1.5 bg-slate-800 hover:bg-slate-700 text-amber-300 text-xs font-medium rounded-lg transition-colors cursor-pointer border border-slate-700 hover:border-amber-500/40"
            title="Minimize subtitles panel"
          >
            <Minimize2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Search and Auto-scroll Filter bar */}
      <div className="p-2.5 border-b border-slate-800/80 bg-slate-900/80 flex items-center justify-between gap-3 text-xs">
        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search subtitles in Kurdish or English..."
            className="w-full bg-slate-950/80 border border-slate-800 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-amber-500/50"
          />
        </div>

        <button
          onClick={() => setAutoScroll(!autoScroll)}
          className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer shrink-0 ${
            autoScroll
              ? 'bg-amber-500/10 text-amber-300 border-amber-500/30'
              : 'bg-slate-800/50 text-slate-400 border-slate-800'
          }`}
          title="Toggle automatic scrolling as the video plays"
        >
          <Clock className="w-3 h-3" />
          <span>Auto-sync</span>
        </button>
      </div>

      {/* Subtitles Scroll List */}
      <div
        ref={scrollContainerRef}
        className="flex-1 overflow-y-auto p-3 space-y-2.5 select-text"
      >
        {filteredSubtitles.length === 0 ? (
          <div className="text-center py-12 text-slate-500 text-xs">
            {searchTerm ? 'No subtitles match your search term.' : 'No subtitles available.'}
          </div>
        ) : (
          filteredSubtitles.map((sub) => {
            const isActive = sub.id === activeSubtitleId;
            const displayStart = Math.max(0, sub.start + syncOffset);
            const displayEnd = Math.max(displayStart + 0.2, (sub.end || sub.start + sub.duration) + syncOffset);

            return (
              <div
                key={sub.id}
                ref={isActive ? activeItemRef : null}
                onClick={() => onSeek(displayStart)}
                className={`group p-3 rounded-xl border transition-all cursor-pointer relative ${
                  isActive
                    ? 'bg-slate-800/90 border-amber-500/60 shadow-md shadow-amber-500/5 ring-1 ring-amber-500/30'
                    : 'bg-slate-950/40 border-slate-800/70 hover:border-slate-700 hover:bg-slate-950/70'
                }`}
              >
                {/* Meta line: Timecode and Quick copy */}
                <div className="flex items-center justify-between text-[11px] mb-1.5">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`font-mono-numbers px-1.5 py-0.5 rounded text-[10px] font-medium ${
                        isActive
                          ? 'bg-amber-500/20 text-amber-300 font-bold'
                          : 'bg-slate-800 text-slate-400 group-hover:text-amber-400'
                      }`}
                    >
                      {formatTimecode(displayStart)}
                    </span>
                    <span className="text-slate-600">→</span>
                    <span className="font-mono-numbers text-slate-500 text-[10px]">
                      {formatTimecode(displayEnd)}
                    </span>
                  </div>

                  <button
                    onClick={(e) => handleCopyItem(e, sub.kurdishText || sub.originalText, sub.id)}
                    className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-white transition-opacity rounded hover:bg-slate-800"
                    title="Copy this line"
                  >
                    {copiedItemId === sub.id ? (
                      <Check className="w-3 h-3 text-emerald-400" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                  </button>
                </div>

                {/* Sorani Kurdish text */}
                <p className="font-kurdish font-semibold text-slate-100 text-sm sm:text-base leading-relaxed tracking-normal">
                  {sub.kurdishText || '...'}
                </p>

                {/* Original English/Source Text */}
                {sub.originalText && (
                  <p className="text-xs text-slate-400/90 mt-1 leading-snug">
                    {sub.originalText}
                  </p>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
