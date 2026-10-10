import React, { useState } from 'react';
import { useBusiness } from '../../context/BusinessContext';
import { useToast } from '../../context/NotificationContext';
import { 
  Code2, 
  Copy, 
  Check
} from 'lucide-react';

type WidgetType = 'FLOATING_BADGE' | 'CAROUSEL' | 'BUTTON_BANNER';

export const EmbedWidgetPage: React.FC = () => {
  const { currentBusiness } = useBusiness();
  const { showToast } = useToast();
  const [widgetType, setWidgetType] = useState<WidgetType>('FLOATING_BADGE');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [copied, setCopied] = useState(false);

  if (!currentBusiness) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center">
        <h2 className="text-xl font-bold text-slate-800">No Business Selected</h2>
      </div>
    );
  }

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://reviewflow.app';
  const reviewUrl = `${origin}/review/${currentBusiness.slug}`;
  const embedUrl = `${origin}/embed/${currentBusiness.slug}?theme=${theme}`;

  const getEmbedCode = () => {
    if (widgetType === 'FLOATING_BADGE') {
      return `<!-- ReviewFlow Social Proof Badge -->
<div id="rf-badge" style="position:fixed;bottom:20px;right:20px;z-index:9999;background:${theme === 'dark' ? '#0f172a' : '#ffffff'};color:${theme === 'dark' ? '#ffffff' : '#0f172a'};border:1px solid #e2e8f0;padding:12px 18px;border-radius:16px;box-shadow:0 10px 25px rgba(0,0,0,0.1);font-family:sans-serif;display:flex;align-items:center;gap:10px;">
  <span style="color:#f59e0b;font-size:18px;">★★★★★</span>
  <div>
    <div style="font-weight:800;font-size:13px;">4.9 Rating on Google</div>
    <div style="font-size:11px;color:#64748b;">${currentBusiness.name}</div>
  </div>
  <a href="${reviewUrl}" target="_blank" style="margin-left:8px;background:#4f46e5;color:white;text-decoration:none;font-size:11px;font-weight:700;padding:6px 12px;border-radius:8px;">Review Us</a>
</div>`;
    }

    if (widgetType === 'CAROUSEL') {
      return `<!-- ReviewFlow Dedicated Social Proof Widget -->
<iframe 
  src="${embedUrl}" 
  width="100%" 
  height="480" 
  frameborder="0" 
  style="border-radius:16px;border:none;box-shadow:0 4px 20px rgba(0,0,0,0.06);max-width:540px;margin:0 auto;display:block;"
  title="Customer Reviews for ${currentBusiness.name}">
</iframe>`;
    }

    return `<!-- ReviewFlow Call-to-Action Banner -->
<div style="background:linear-gradient(135deg, #4f46e5, #7c3aed);color:white;padding:24px;border-radius:20px;text-align:center;font-family:sans-serif;">
  <h3 style="margin:0 0 8px 0;font-size:20px;font-weight:800;">Loved your experience at ${currentBusiness.name}?</h3>
  <p style="margin:0 0 16px 0;font-size:13px;opacity:0.9;">Help others discover us by sharing a genuine review in 30 seconds.</p>
  <a href="${reviewUrl}" target="_blank" style="background:white;color:#4f46e5;text-decoration:none;font-weight:800;font-size:13px;padding:10px 20px;border-radius:12px;display:inline-block;">Write a Review ★★★★★</a>
</div>`;
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(getEmbedCode());
      setCopied(true);
      showToast('Embed code copied to clipboard!', 'success');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast('Failed to copy. Please manually select and copy the code.', 'error');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-6 sm:space-y-8">
      {/* Header */}
      <div>
        <div className="inline-flex items-center space-x-1.5 bg-violet-50 border border-violet-200 px-3 py-1 rounded-full text-xs font-bold text-violet-700 mb-2">
          <Code2 className="w-3.5 h-3.5" />
          <span>Website Social Proof Marketing</span>
        </div>
        <h1 className="text-xl sm:text-2xl font-black text-slate-900 flex items-center space-x-2">
          <span>Website Embed Widgets</span>
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Showcase verified reviews and invite visitors to leave reviews directly on your website.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Widget Selector & Customizer */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-2">Select Widget Style</label>
              <div className="space-y-2">
                {[
                  { id: 'FLOATING_BADGE', title: 'Floating Corner Badge', desc: 'Sticky badge in bottom-right corner of website' },
                  { id: 'CAROUSEL', title: 'Interactive Review Funnel', desc: 'Embedded interactive widget on your homepage' },
                  { id: 'BUTTON_BANNER', title: 'Call-to-Action Banner', desc: 'High-converting banner for blog or checkout page' }
                ].map(w => (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => setWidgetType(w.id as WidgetType)}
                    className={`w-full text-left p-3 rounded-xl border transition ${
                      widgetType === w.id
                        ? 'border-indigo-600 bg-indigo-50/40 ring-2 ring-indigo-200 text-indigo-900'
                        : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <div className="font-bold text-xs">{w.title}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">{w.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-2">Widget Theme</label>
              <div className="flex space-x-2">
                <button
                  type="button"
                  onClick={() => setTheme('light')}
                  className={`flex-1 py-2 rounded-xl text-xs font-bold border transition ${
                    theme === 'light' ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-slate-50 text-slate-600 border-slate-200'
                  }`}
                >
                  Light Theme
                </button>
                <button
                  type="button"
                  onClick={() => setTheme('dark')}
                  className={`flex-1 py-2 rounded-xl text-xs font-bold border transition ${
                    theme === 'dark' ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-slate-50 text-slate-600 border-slate-200'
                  }`}
                >
                  Dark Theme
                </button>
              </div>
            </div>
          </div>

          {/* Copy Snippet Card */}
          <div className="bg-slate-900 text-white p-5 rounded-2xl shadow-xl space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-400">HTML Embed Code</span>
              <button
                onClick={handleCopyCode}
                className="bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1.5 rounded-lg text-xs font-bold flex items-center space-x-1.5 transition"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy Code'}</span>
              </button>
            </div>

            <pre className="text-[11px] font-mono bg-slate-950 p-3 rounded-xl overflow-x-auto text-emerald-400 max-h-40">
              {getEmbedCode()}
            </pre>
            <p className="text-[10px] text-slate-400">
              Paste this snippet inside your website's HTML, WordPress elementor, or Shopify theme.
            </p>
          </div>
        </div>

        {/* Live Preview Canvas */}
        <div className="lg:col-span-7 bg-slate-100 rounded-2xl border border-slate-200 p-6 flex flex-col justify-center items-center min-h-[400px]">
          <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4">
            Live Preview on your website
          </div>

          {widgetType === 'FLOATING_BADGE' && (
            <div className={`p-4 rounded-2xl border shadow-xl flex items-center space-x-3.5 max-w-sm ${
              theme === 'dark' ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900'
            }`}>
              <div className="text-amber-400 text-xl font-black">★★★★★</div>
              <div>
                <div className="font-extrabold text-xs">4.9 Rating on Google</div>
                <div className="text-[11px] text-slate-400 truncate max-w-[140px]">{currentBusiness.name}</div>
              </div>
              <a
                href={reviewUrl}
                target="_blank"
                rel="noreferrer"
                className="bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold px-3 py-1.5 rounded-lg transition"
              >
                Review Us
              </a>
            </div>
          )}

          {widgetType === 'BUTTON_BANNER' && (
            <div className="bg-gradient-to-tr from-indigo-700 to-violet-700 text-white p-6 rounded-2xl shadow-xl text-center max-w-md w-full">
              <h3 className="font-black text-base mb-1">Loved your visit at {currentBusiness.name}?</h3>
              <p className="text-xs text-indigo-100 mb-4">Help others discover us by sharing a genuine review in 30 seconds.</p>
              <a
                href={reviewUrl}
                target="_blank"
                rel="noreferrer"
                className="bg-white text-indigo-700 font-black text-xs px-4 py-2 rounded-xl inline-block shadow-md"
              >
                Write a Review ★★★★★
              </a>
            </div>
          )}

          {widgetType === 'CAROUSEL' && (
            <div className={`p-5 rounded-2xl border shadow-xl max-w-md w-full space-y-3 transition-colors ${
              theme === 'dark' ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900'
            }`}>
              <div className="flex items-center justify-between">
                <span className="font-bold text-xs">{currentBusiness.name} Reviews</span>
                <span className="text-amber-400 text-xs font-bold">★★★★★ 4.9</span>
              </div>
              <div className={`p-3 rounded-xl border text-xs italic ${
                theme === 'dark' ? 'bg-slate-800 border-slate-700 text-slate-200' : 'bg-slate-50 border-slate-100 text-slate-700'
              }`}>
                "The dum biryani was mouth-watering and service was polite and warm. Definitely recommended!"
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span>Verified Google Review</span>
                <a
                  href={embedUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-indigo-500 font-bold hover:underline"
                >
                  Test Embed Route ↗
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
