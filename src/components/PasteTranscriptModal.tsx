import React, { useState } from 'react';
import { X, FileText, ArrowRight, HelpCircle } from 'lucide-react';
import { parseRawTranscript } from '../utils/subtitleUtils.ts';

interface PasteTranscriptModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (transcriptText: string) => void;
  videoTitle?: string;
}

export const PasteTranscriptModal: React.FC<PasteTranscriptModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  videoTitle,
}) => {
  const [text, setText] = useState('');
  const [previewCount, setPreviewCount] = useState<number | null>(null);

  if (!isOpen) return null;

  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setText(val);
    if (val.trim()) {
      const parsed = parseRawTranscript(val);
      setPreviewCount(parsed.length);
    } else {
      setPreviewCount(null);
    }
  };

  const handleApply = () => {
    if (!text.trim()) return;
    onSubmit(text.trim());
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <FileText className="w-4 h-4" />
            </span>
            <div>
              <h3 className="font-bold text-white text-base">Paste Transcript or Subtitles</h3>
              <p className="text-xs text-slate-400">
                Directly translate pasted YouTube transcripts or SRT text into Sorani Kurdish
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          <div className="p-3 bg-slate-950/60 border border-slate-800 rounded-xl text-xs text-slate-400 space-y-1.5">
            <div className="flex items-center gap-1.5 text-amber-300 font-semibold">
              <HelpCircle className="w-3.5 h-3.5" />
              <span>How to copy transcripts from YouTube:</span>
            </div>
            <p className="leading-relaxed">
              On the YouTube video page, click <strong className="text-slate-200">... (More)</strong> under the title $\rightarrow$ <strong className="text-slate-200">Show transcript</strong> $\rightarrow$ select and copy all lines, then paste below. Standard <code className="text-amber-300">.srt</code> and WebVTT files are also supported!
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Transcript Text or SRT Content:
            </label>
            <textarea
              value={text}
              onChange={handleTextChange}
              rows={9}
              placeholder={`Example:\n0:00 In this video, we explore...\n0:05 The first key principle...\n0:12 Why human behavior works this way...`}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs sm:text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:border-amber-500/50 font-mono"
            />
          </div>

          {previewCount !== null && (
            <div className="text-xs text-amber-400/90 font-mono-numbers">
              ✓ Recognized {previewCount} subtitle segments ready for Sorani translation
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/40 flex items-center justify-between">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs text-slate-400 hover:text-white transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            onClick={handleApply}
            disabled={!text.trim()}
            className="flex items-center gap-2 px-5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs rounded-lg transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
          >
            <span>Translate to Sorani (کوردی)</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
