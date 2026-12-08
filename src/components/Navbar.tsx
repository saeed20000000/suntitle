import React from 'react';
import { Languages } from 'lucide-react';

interface NavbarProps {
  onOpenLibrary?: () => void;
  onOpenHowItWorks?: () => void;
  cachedCount?: number;
}

export const Navbar: React.FC<NavbarProps> = () => {
  return (
    <header className="flex items-center justify-between gap-8 px-6 py-4 border-b border-slate-800 bg-slate-950/80 backdrop-blur-md sticky top-0 z-30">
      {/* Brand wordmark */}
      <a href="/" className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0">
        <span className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
          <Languages className="w-4 h-4" />
        </span>
        <span>KurdishSub</span>
      </a>
    </header>
  );
};
