import React, { useState } from 'react';
import { Youtube, ArrowRight, X, Clock, Captions } from 'lucide-react';

interface UrlInputBarProps {
  url: string;
  setUrl: (url: string) => void;
  onTranslate: (overrideUrl?: string) => void;
  onCheckCaptions: (overrideUrl?: string) => void;
  onOpenPasteModal?: () => void;
  isLoading: boolean;
  isCheckingCaptions: boolean;
}

export const SAMPLE_VIDEOS = [
  {
    title: '5 Dark Psychology Tricks That Control Anyone',
    url: 'https://www.youtube.com/watch?v=-u2y6fFzx8M',
    desc: 'Psychology principles & behavioral triggers',
  },
  {
    title: 'Rick Astley - Never Gonna Give You Up',
    url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    desc: 'Classic song with standard captions',
  },
  {
    title: 'How Folding Paper Can Get You to the Moon',
    url: 'https://www.youtube.com/watch?v=AmFMJC45f1Q',
    desc: 'Short 3-minute TED-Ed animation',
  },
];

export const UrlInputBar: React.FC<UrlInputBarProps> = ({
  url,
  setUrl,
  onTranslate,
  onCheckCaptions,
  isLoading,
  isCheckingCaptions,
}) => {
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) {
      setErrorMsg('Please paste or type a YouTube video URL.');
      return;
    }
    setErrorMsg('');
    onTranslate();
  };

  const handleCheckClick = () => {
    if (!url.trim()) {
      setErrorMsg('Please paste or type a YouTube video URL.');
      return;
    }
    setErrorMsg('');
    onCheckCaptions();
  };

  const busy = isLoading || isCheckingCaptions;

  return (
    <section className="w-full">
      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="relative flex flex-col sm:flex-row items-stretch gap-2 p-2 bg-slate-900 border border-slate-800 rounded-xl shadow-lg focus-within:border-amber-500/50 transition-all">
          <div className="relative flex-1 flex items-center min-w-0">
            <span className="pl-3.5 pr-2.5 text-slate-500 shrink-0">
              <Youtube className="w-5 h-5 text-red-500" />
            </span>
            <input
              type="text"
              value={url}
              onChange={(e) => {
                setUrl(e.target.value);
                if (errorMsg) setErrorMsg('');
              }}
              placeholder="Paste YouTube video URL (e.g., https://www.youtube.com/watch?v=...)"
              disabled={busy}
              className="w-full bg-transparent text-slate-100 placeholder-slate-500 text-sm py-2 pr-8 focus:outline-none disabled:opacity-50"
            />
            {url && !busy && (
              <button
                type="button"
                onClick={() => setUrl('')}
                className="absolute right-2 text-slate-400 hover:text-white p-1 rounded-md"
                title="Clear"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex items-stretch gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCheckClick}
              disabled={busy || !url.trim()}
              className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-3 bg-slate-800 hover:bg-slate-700 text-slate-100 font-semibold text-sm rounded-lg border border-slate-700 hover:border-amber-500/40 transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap cursor-pointer"
              title="First check if official YouTube subtitle captions exist and grab them"
            >
              {isCheckingCaptions ? (
                <>
                  <span className="w-4 h-4 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
                  <span className="font-kurdish">پشکنین...</span>
                </>
              ) : (
                <>
                  <Captions className="w-4 h-4 text-amber-400" />
                  <span>Check Captions</span>
                </>
              )}
            </button>

            <button
              type="submit"
              disabled={busy || !url.trim()}
              className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-5 py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shadow-sm cursor-pointer"
            >
              {isLoading ? (
                <>
                  <span className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                  <span>Processing...</span>
                </>
              ) : (
                <>
                  <span>Translate to Sorani</span>
                  <span className="font-kurdish font-bold text-xs bg-slate-950/20 px-1.5 py-0.5 rounded">
                    کوردی
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </div>

        {errorMsg && (
          <p className="text-xs text-rose-400 pl-2">{errorMsg}</p>
        )}

        {/* Cost/Duration Rule */}
        <div className="flex flex-wrap items-center justify-end gap-3 text-xs text-slate-400 px-1">
          <div className="flex items-center gap-1.5 text-slate-500">
            <Clock className="w-3.5 h-3.5 text-amber-500/80" />
            <span>Max limit: 20 min per video</span>
          </div>
        </div>
      </form>
    </section>
  );
};
