import React from 'react';
import { Database, FileText, Cpu, CheckCircle2, AlertCircle } from 'lucide-react';

export interface ProgressState {
  stage: 'checking_cache' | 'fetching_metadata' | 'fetching_transcript' | 'extracting_audio' | 'whisper_transcription' | 'translating' | 'completed' | 'error';
  percent: number;
  message: string;
  cached?: boolean;
}

interface ProgressIndicatorProps {
  progress: ProgressState | null;
  error?: string | null;
  onOpenPasteModal?: () => void;
}

export const ProgressIndicator: React.FC<ProgressIndicatorProps> = ({
  progress,
  error,
  onOpenPasteModal,
}) => {
  if (error) {
    const isBotCheck = error.toLowerCase().includes('bot') || error.toLowerCase().includes('sign in');
    return (
      <div className="p-4 bg-rose-950/40 border border-rose-800/60 rounded-xl text-rose-200 text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-lg">
        <div className="flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
          <div>
            <h4 className="font-semibold text-rose-300">
              {isBotCheck ? 'YouTube Authentication / Bot Check' : 'Processing Interrupted'}
            </h4>
            <p className="text-xs text-rose-300/80 mt-1 leading-relaxed">{error}</p>
          </div>
        </div>

        {onOpenPasteModal && (
          <button
            onClick={onOpenPasteModal}
            className="px-3.5 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-center shadow-sm"
          >
            Paste Transcript / SRT
          </button>
        )}
      </div>
    );
  }

  if (!progress) return null;

  const isCompleted = progress.percent >= 100;

  return (
    <div className="p-4 bg-slate-900 border border-slate-800 rounded-xl shadow-md space-y-3">
      {/* Top row status */}
      <div className="flex items-center justify-between text-xs">
        <div className="flex items-center gap-2">
          {isCompleted ? (
            <span className="flex items-center gap-1.5 text-emerald-400 font-semibold">
              <CheckCircle2 className="w-4 h-4" />
              <span>Ready</span>
            </span>
          ) : (
            <span className="flex items-center gap-1.5 text-amber-400 font-semibold">
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
              <span>Processing</span>
            </span>
          )}
          <span className="text-slate-400">·</span>
          <span className="text-slate-200 font-medium truncate max-w-[280px] sm:max-w-md">
            {progress.message}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {progress.cached && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 rounded text-[11px] font-mono-numbers">
              <Database className="w-3 h-3" />
              <span>SQLite Cache Hit</span>
            </span>
          )}
          <span className="text-amber-400 font-mono-numbers font-bold text-xs">
            {progress.percent}%
          </span>
        </div>
      </div>

      {/* Animated Progress Bar */}
      <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden p-0.5">
        <div
          className={`h-full rounded-full transition-all duration-300 ${
            isCompleted
              ? 'bg-emerald-500'
              : 'bg-gradient-to-r from-amber-600 via-amber-400 to-amber-300'
          }`}
          style={{ width: `${Math.min(100, Math.max(2, progress.percent))}%` }}
        />
      </div>

      {/* Workflow Step Chips */}
      <div className="grid grid-cols-4 gap-2 pt-1 text-[11px] text-slate-500 font-medium text-center">
        <div
          className={`flex items-center justify-center gap-1 py-1 rounded border transition-colors ${
            progress.percent >= 10
              ? 'border-amber-500/30 bg-amber-500/5 text-amber-300'
              : 'border-slate-800 bg-slate-950/40'
          }`}
        >
          <Database className="w-3 h-3 shrink-0" />
          <span className="truncate">1. Cache Check</span>
        </div>
        <div
          className={`flex items-center justify-center gap-1 py-1 rounded border transition-colors ${
            progress.percent >= 30
              ? 'border-amber-500/30 bg-amber-500/5 text-amber-300'
              : 'border-slate-800 bg-slate-950/40'
          }`}
        >
          <FileText className="w-3 h-3 shrink-0" />
          <span className="truncate">2. Transcript</span>
        </div>
        <div
          className={`flex items-center justify-center gap-1 py-1 rounded border transition-colors ${
            progress.percent >= 60
              ? 'border-amber-500/30 bg-amber-500/5 text-amber-300'
              : 'border-slate-800 bg-slate-950/40'
          }`}
        >
          <Cpu className="w-3 h-3 shrink-0" />
          <span className="truncate">3. Gemini Sorani</span>
        </div>
        <div
          className={`flex items-center justify-center gap-1 py-1 rounded border transition-colors ${
            progress.percent >= 100
              ? 'border-emerald-500/30 bg-emerald-500/5 text-emerald-300'
              : 'border-slate-800 bg-slate-950/40'
          }`}
        >
          <CheckCircle2 className="w-3 h-3 shrink-0" />
          <span className="truncate">4. Synced Output</span>
        </div>
      </div>
    </div>
  );
};
