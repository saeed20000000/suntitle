import React from 'react';
import { Database, X, Play, Trash2, Clock, Calendar, ExternalLink } from 'lucide-react';
import { formatTimecode } from '../utils/subtitleUtils.ts';

export interface CachedVideoSummary {
  videoId: string;
  videoTitle: string;
  videoDuration: number;
  segmentCount: number;
  createdAt: number;
}

interface CacheLibraryModalProps {
  isOpen: boolean;
  onClose: () => void;
  cachedVideos: CachedVideoSummary[];
  onSelectVideo: (videoId: string) => void;
  onDeleteVideo: (videoId: string) => void;
  onClearAll: () => void;
}

export const CacheLibraryModal: React.FC<CacheLibraryModalProps> = ({
  isOpen,
  onClose,
  cachedVideos,
  onSelectVideo,
  onDeleteVideo,
  onClearAll,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Modal Header */}
        <div className="p-4 sm:p-5 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Database className="w-4 h-4" />
            </span>
            <div>
              <h3 className="font-bold text-white text-base">SQLite Translation Cache</h3>
              <p className="text-xs text-slate-400">
                Instantly replay previously translated videos with zero API cost
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* List of Cached Translations */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3">
          {cachedVideos.length === 0 ? (
            <div className="text-center py-12 text-slate-500 space-y-2">
              <Database className="w-8 h-8 mx-auto text-slate-600" />
              <p className="text-sm">No translations cached yet.</p>
              <p className="text-xs text-slate-600">
                Any video you translate will be stored locally in SQLite for instant reuse.
              </p>
            </div>
          ) : (
            cachedVideos.map((item) => (
              <div
                key={item.videoId}
                className="p-3.5 bg-slate-950/60 border border-slate-800/80 rounded-xl hover:border-amber-500/40 transition-all flex items-center justify-between gap-3 group"
              >
                <div
                  onClick={() => {
                    onSelectVideo(item.videoId);
                    onClose();
                  }}
                  className="flex items-center gap-3 min-w-0 flex-1 cursor-pointer"
                >
                  <div className="relative w-20 h-12 bg-slate-800 rounded-lg overflow-hidden shrink-0 border border-slate-800 group-hover:border-amber-500/30">
                    <img
                      src={`https://img.youtube.com/vi/${item.videoId}/hqdefault.jpg`}
                      alt={item.videoTitle}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-slate-950/30 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <Play className="w-4 h-4 text-amber-400 fill-amber-400" />
                    </div>
                  </div>

                  <div className="min-w-0 flex-1">
                    <h4 className="text-sm font-semibold text-slate-200 group-hover:text-amber-300 truncate transition-colors">
                      {item.videoTitle}
                    </h4>
                    <div className="flex items-center gap-2 text-[11px] text-slate-400 mt-1">
                      <span className="flex items-center gap-1 font-mono-numbers">
                        <Clock className="w-3 h-3 text-slate-500" />
                        <span>{formatTimecode(item.videoDuration)}</span>
                      </span>
                      <span>·</span>
                      <span className="font-mono-numbers text-amber-400/90 font-medium">
                        {item.segmentCount} subtitles
                      </span>
                      <span>·</span>
                      <span>
                        {new Date(item.createdAt).toLocaleDateString(undefined, {
                          month: 'short',
                          day: 'numeric',
                        })}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => {
                      onSelectVideo(item.videoId);
                      onClose();
                    }}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-amber-500 hover:text-slate-950 text-slate-200 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                  >
                    Load
                  </button>
                  <button
                    onClick={() => onDeleteVideo(item.videoId)}
                    className="p-1.5 text-slate-500 hover:text-rose-400 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
                    title="Delete from cache"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Modal Footer */}
        {cachedVideos.length > 0 && (
          <div className="p-3 sm:p-4 border-t border-slate-800 bg-slate-950/40 flex items-center justify-between text-xs text-slate-400">
            <span>{cachedVideos.length} cached translations in SQLite</span>
            <button
              onClick={onClearAll}
              className="text-rose-400 hover:text-rose-300 transition-colors cursor-pointer"
            >
              Clear entire cache
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
