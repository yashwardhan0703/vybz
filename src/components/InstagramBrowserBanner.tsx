import { useState } from 'react';
import { ExternalLink, X } from 'lucide-react';

const BANNER_DISMISS_KEY = 'vybz_ig_banner_dismissed_v1';
const POPUP_DISMISS_KEY = 'vybz_ig_popup_dismissed_v1';

function detectMetaInAppBrowser(): { isMeta: boolean; isIOS: boolean } {
  if (typeof navigator === 'undefined') return { isMeta: false, isIOS: false };
  const ua = navigator.userAgent || '';
  if (ua.includes('VybZApp')) return { isMeta: false, isIOS: false };
  const isMeta = /Instagram|FBAN|FBAV/i.test(ua);
  const isIOS = /iPhone|iPad|iPod/i.test(ua);
  return { isMeta, isIOS };
}

/**
 * Non-intrusive top banner + 1-time session popup shown ONLY inside Instagram / Facebook
 * in-app browsers. Guides users to open in Chrome / Safari for smooth playback & App download.
 */
export default function InstagramBrowserBanner() {
  const [{ isMeta, isIOS }] = useState(() => detectMetaInAppBrowser());
  const [bannerDismissed, setBannerDismissed] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(BANNER_DISMISS_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [popupDismissed, setPopupDismissed] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(POPUP_DISMISS_KEY) === '1';
    } catch {
      return false;
    }
  });

  if (!isMeta) return null;

  const handleDismissBanner = () => {
    setBannerDismissed(true);
    try {
      sessionStorage.setItem(BANNER_DISMISS_KEY, '1');
    } catch {}
  };

  const handleDismissPopup = () => {
    setPopupDismissed(true);
    try {
      sessionStorage.setItem(POPUP_DISMISS_KEY, '1');
    } catch {}
  };

  const currentUrl =
    typeof window !== 'undefined' ? window.location.href : 'https://vybzmusic.online';
  const urlWithoutScheme = currentUrl.replace(/^https?:\/\//i, '');
  const androidIntentUrl = `intent://${urlWithoutScheme}#Intent;scheme=https;action=android.intent.action.VIEW;S.browser_fallback_url=${encodeURIComponent(
    currentUrl
  )};end`;

  return (
    <>
      {!bannerDismissed && (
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
              onClick={handleDismissBanner}
              aria-label="Dismiss browser tip"
              className="rounded-full p-1 text-white/50 hover:bg-white/10 hover:text-white transition-colors"
            >
              <X size={14} />
            </button>
          </div>
        </div>
      )}

      {!popupDismissed && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="ig-browser-popup-title"
          className="fixed inset-0 z-[10002] flex items-center justify-center bg-black/75 px-4 backdrop-blur-sm animate-fade-in"
        >
          <div className="relative w-full max-w-sm rounded-3xl border border-amber-400/35 bg-[#0e1420] p-5 text-center shadow-2xl">
            <button
              type="button"
              onClick={handleDismissPopup}
              aria-label="Close popup"
              className="absolute right-3.5 top-3.5 rounded-full p-1.5 text-white/45 hover:bg-white/10 hover:text-white transition-colors"
            >
              <X size={16} />
            </button>

            <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-2xl border border-amber-400/30 bg-amber-400/15 text-2xl">
              🎧
            </div>

            <span className="inline-block rounded-full border border-amber-400/25 bg-amber-400/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-300">
              Instagram Browser
            </span>

            <h2
              id="ig-browser-popup-title"
              className="mt-2.5 text-base font-extrabold text-white leading-snug"
            >
              Smooth Playback Ke Liye Chrome Me Kholein
            </h2>

            <p className="mt-2 text-xs leading-relaxed text-white/75">
              Instagram ke browser me songs <span className="font-semibold text-amber-300">slow chal sakte hain ya atak sakte hain</span>. Smooth music &amp; App ke liye Chrome me open karein.
            </p>

            {isIOS ? (
              <div className="mt-4 rounded-2xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-xs text-amber-200">
                Upar right corner me <span className="font-bold text-white">⋯</span> tap karein →{' '}
                <span className="font-bold text-white">Open in Safari</span>
              </div>
            ) : (
              <div className="mt-4 space-y-2">
                <a
                  href={androidIntentUrl}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-amber-400 to-orange-500 px-5 py-2.5 text-xs font-extrabold text-black shadow-lg shadow-amber-500/20 hover:brightness-110 active:scale-[0.98] transition-all"
                >
                  <span>Open in Chrome</span>
                  <ExternalLink size={14} />
                </a>
                <p className="text-[11px] text-white/45">
                  Ya upar <span className="font-semibold text-white/70">⋮ → Open in Browser</span> tap karein
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={handleDismissPopup}
              className="mt-3.5 text-xs font-medium text-white/50 underline underline-offset-2 hover:text-white/80 transition-colors"
            >
              Continue here anyway
            </button>
          </div>
        </div>
      )}
    </>
  );
}
