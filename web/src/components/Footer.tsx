import React from 'react';
import { ShieldCheck, Heart } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-white border-t border-slate-200 mt-auto py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4 text-center md:text-left">
          <div className="flex items-start sm:items-center space-x-2 text-slate-500 text-xs leading-relaxed max-w-2xl">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5 sm:mt-0" />
            <span>
              <strong>Ethical Review Guarantee:</strong> We never fabricate reviews, force 5-star ratings, or auto-submit without customer consent.
            </span>
          </div>
          <div className="text-xs text-slate-400 flex items-center justify-center space-x-1 shrink-0">
            <span>Built for genuine customer feedback with</span>
            <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" />
          </div>
        </div>
      </div>
    </footer>
  );
};
