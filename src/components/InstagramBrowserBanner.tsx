import { useState } from 'react';
import { ExternalLink, X } from 'lucide-react';

const DISMISS_KEY = 'vybz_ig_banner_dismissed_v1';

function detectMetaInAppBrowser(): { isMeta: boolean; isIOS: boolean } {
  if (typeof navigator === 'undefined') return { isMeta: false, isIOS: false };
  const ua = navigator.userAgent || '';
  if (ua.includes('VybZApp')) return { isMeta: false, isIOS: false };
  const isMeta = /Instagram|FBAN|FBAV/i.test(ua);
  const isIOS = /iPhone|iPad|iPod/i.test(ua);
  return { isMeta, isIOS };
}

/**
 * Non-intrusive top banner shown ONLY inside Instagram / Facebook in-app browsers.
 * Guides users to open in Chrome / Safari for smooth instant playback & APK download.
 */
export default function InstagramBrowserBanner() {
  const [{ isMeta, isIOS }] = useState(() => detectMetaInAppBrowser());
  const [dismissed, setDismissed] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(DISMISS_KEY) === '1';
    } catch {
      return false;
    }
  });

  if (!isMeta || dismissed) return null;

  const handleDismiss = () => {
    setDismissed(true);
    try {
      sessionStorage.setItem(DISMISS_KEY, '1');
    } catch {}
  };

  const currentUrl =
    typeof window !== 'undefined' ? window.location.href : 'https://vybzmusic.online';
  const urlWithoutScheme = currentUrl.replace(/^https?:\/\//i, '');
  const androidIntentUrl = `intent://${urlWithoutScheme}#Intent;scheme=https;action=android.intent.action.VIEW;S.browser_fallback_url=${encodeURIComponent(
    currentUrl
  )};end`;

  return (
    <div
      role="region"
      aria-label="Open in external browser for best playback"
      className="relative z-50 flex items-center justify-between gap-2 border-b border-amber-400/30 bg-[#121826] px-3 py-2 text-xs text-white shadow-md"
    >
      <div className="min-w-0 flex-1">
        {isIOS ? (
          <p className="text-[11px] leading-snug font-medium text-amber-200">
            🎧 Smooth playback ke liye: <span className="font-bold text-white">⋯ → Open in Safari</span>
          </p>
        ) : (
          <p className="text-[11px] leading-snug font-medium text-amber-200">
            🎧 Smooth playback &amp; App ke liye <span className="font-bold text-white">Chrome</span> me kholein{' '}
            <span className="text-white/55">(⋮ → Open in Browser)</span>
          </p>
        )}
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        {!isIOS && (
          <a
            href={androidIntentUrl}
            className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-2.5 py-1 text-[11px] font-bold text-black shadow-sm hover:brightness-110 active:scale-95 transition-all"
          >
            <span>Open in Chrome</span>
            <ExternalLink size={11} />
          </a>
        )}
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Dismiss browser tip"
          className="rounded-full p-1 text-white/50 hover:bg-white/10 hover:text-white transition-colors"
        >
          <X size={14} />
        </button>
      </div>
    </div>
  );
}
