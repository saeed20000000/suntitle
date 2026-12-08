import React from 'react';
import { X, Youtube, Cpu, Database, FileText, CheckCircle2, Mic } from 'lucide-react';

interface HowItWorksModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const HowItWorksModal: React.FC<HowItWorksModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Cpu className="w-4 h-4" />
            </span>
            <div>
              <h3 className="font-bold text-white text-base">How KurdishSub Works</h3>
              <p className="text-xs text-slate-400">End-to-end translation pipeline & architecture</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 text-xs sm:text-sm text-slate-300">
          <div className="flex gap-3">
            <div className="w-7 h-7 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-amber-400 font-bold shrink-0">
              1
            </div>
            <div>
              <h4 className="font-semibold text-white">Local SQLite Cache Check</h4>
              <p className="text-slate-400 mt-1 leading-relaxed">
                Before initiating any API or network calls, the video ID is checked against a local SQLite database (<code className="text-amber-300">kurdish_subtitles.db</code>). If previously translated, the subtitles load instantly in milliseconds.
              </p>
            </div>
          </div>

          <div className="flex gap-3">
            <div className="w-7 h-7 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-amber-400 font-bold shrink-0">
              2
            </div>
            <div>
              <h4 className="font-semibold text-white">Validation & Duration Guard</h4>
              <p className="text-slate-400 mt-1 leading-relaxed">
                Videos longer than 20 minutes are guarded against processing to prevent excessive API costs and bandwidth consumption.
              </p>
            </div>
          </div>

          <div className="flex gap-3">
            <div className="w-7 h-7 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-amber-400 font-bold shrink-0">
              3
            </div>
            <div>
              <h4 className="font-semibold text-white">Transcript Fetching & Audio Fallback</h4>
              <p className="text-slate-400 mt-1 leading-relaxed">
                The backend first attempts to retrieve native YouTube captions via <code className="text-amber-300">youtube-transcript</code>. If no captions exist on the video, the audio is downloaded and transcribed using OpenAI Whisper API (or Gemini audio transcription) to generate accurate timestamps.
              </p>
            </div>
          </div>

          <div className="flex gap-3">
            <div className="w-7 h-7 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-amber-400 font-bold shrink-0">
              4
            </div>
            <div>
              <h4 className="font-semibold text-white">Gemini 3.8 Flash Chunked Translation</h4>
              <p className="text-slate-400 mt-1 leading-relaxed">
                Subtitles are partitioned into manageable chunks of 20 segments and translated with Gemini 3.8 Flash using a specialized system prompt enforcing natural Sorani Kurdish phrasing and standard Kurdish Arabic orthography (ێ, ۆ, ڕ, ڵ, ڤ, چ, پ, ژ, گ, ە, وو).
              </p>
            </div>
          </div>

          <div className="flex gap-3">
            <div className="w-7 h-7 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-amber-400 font-bold shrink-0">
              5
            </div>
            <div>
              <h4 className="font-semibold text-white">Real-Time WebSockets & SRT Generation</h4>
              <p className="text-slate-400 mt-1 leading-relaxed">
                Real-time progress updates are emitted to the client via Socket.io / SSE. The translated segments are synchronized to YouTube playback and can be downloaded as standard <code className="text-amber-300">.srt</code> and <code className="text-amber-300">.vtt</code> subtitle files.
              </p>
            </div>
          </div>
        </div>

        <div className="p-4 border-t border-slate-800 bg-slate-950/40 text-right">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white font-medium text-xs rounded-lg transition-colors cursor-pointer"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
};
