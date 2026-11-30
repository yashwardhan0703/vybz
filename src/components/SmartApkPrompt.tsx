import { useState, useEffect } from 'react';
import { Download, X, Check, Smartphone } from 'lucide-react';
import { trackEvent } from '../utils/analytics';

const DISMISS_KEY = 'vybz_apk_prompt_dismissed_until';
const PERMANENT_DISMISS_KEY = 'vybz_apk_prompt_permanent_dismiss';
const PROMPT_COUNT_KEY = 'vybz_apk_prompt_show_count';
const APK_DOWNLOADED_KEY = 'vybz_apk_downloaded';
const SONGS_PLAYED_KEY = 'vybz_songs_played_count';

export default function SmartApkPrompt() {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    // 1. HARD BLOCK: Desktop / PC / Mac / Linux (Only mobile web)
    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    const isAndroid = /Android/i.test(navigator.userAgent);
    if (!isMobile || !isAndroid) return;

    // 2. HARD BLOCK: Native Android APK or PWA Standalone app
    const isVybZApp = /VybZApp/i.test(navigator.userAgent) || Boolean((window as unknown as { VybZNative?: unknown }).VybZNative);
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches;
    if (isVybZApp || isStandalone) return;

    // 3. HARD BLOCK: Permanent mute / Already downloaded / Already have it
    if (localStorage.getItem(PERMANENT_DISMISS_KEY) === 'true') return;
    if (localStorage.getItem(APK_DOWNLOADED_KEY) === 'true') return;

    // 4. TEMPORARY DISMISS CHECK (e.g. dismissed for 14 days)
    const dismissedUntil = Number(localStorage.getItem(DISMISS_KEY) || 0);
    if (Date.now() < dismissedUntil) return;

    // 5. MAX STRIKES CHECK: Max 2 times lifetime
    const showCount = Number(localStorage.getItem(PROMPT_COUNT_KEY) || 0);
    if (showCount >= 2) {
      localStorage.setItem(PERMANENT_DISMISS_KEY, 'true');
      return;
    }

    // 6. RETURNING POWER USER BLOCK: If user already has 3+ liked songs, don't nag them
    try {
      const liked = JSON.parse(localStorage.getItem('vybz_music_liked_songs') || '[]');
      if (Array.isArray(liked) && liked.length >= 3) return;
    } catch {}

    // Check songs played count
    const checkPlayThreshold = () => {
      const played = Number(localStorage.getItem(SONGS_PLAYED_KEY) || 0);
      if (played >= 2) {
        setIsVisible(true);
        localStorage.setItem(PROMPT_COUNT_KEY, String(showCount + 1));
        trackEvent('apk_prompt_shown', { count: showCount + 1 });
      }
    };

    // Initial check + listen for song ends/changes
    checkPlayThreshold();
    window.addEventListener('vybz-song-played', checkPlayThreshold);
    return () => window.removeEventListener('vybz-song-played', checkPlayThreshold);
  }, []);

  // Auto-dismiss smoothly after 10 seconds so user never gets stuck
  useEffect(() => {
    if (!isVisible) return;
    const timer = setTimeout(() => {
      handleSoftDismiss();
    }, 10000);
    return () => clearTimeout(timer);
  }, [isVisible]);

  const handleDownload = () => {
    localStorage.setItem(APK_DOWNLOADED_KEY, 'true');
    localStorage.setItem(PERMANENT_DISMISS_KEY, 'true');
    setIsVisible(false);
    trackEvent('apk_download', { source: 'smart_banner' });

    const link = document.createElement('a');
    link.href = 'https://vybzmusic.online/vybz.apk';
    link.setAttribute('download', 'vybz.apk');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePermanentDismiss = () => {
    localStorage.setItem(PERMANENT_DISMISS_KEY, 'true');
    setIsVisible(false);
    trackEvent('apk_prompt_dismiss', { reason: 'already_have_app' });
  };

  const handleSoftDismiss = () => {
    // 14 days silent
    const fourteenDays = Date.now() + 14 * 24 * 60 * 60 * 1000;
    localStorage.setItem(DISMISS_KEY, String(fourteenDays));
    setIsVisible(false);
    trackEvent('apk_prompt_dismiss', { reason: 'soft_close' });
  };

  if (!isVisible) return null;

  return (
    <aside
      aria-label="App suggestion"
      className="fixed bottom-[88px] sm:bottom-[92px] inset-x-2 sm:inset-x-auto sm:right-4 z-50 max-w-sm rounded-2xl border border-amber-400/30 bg-[#0d131f]/95 p-3 text-white shadow-2xl backdrop-blur-md animate-fade-in transition-all"
    >
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-amber-400/15 text-amber-400 border border-amber-400/30">
            <Smartphone size={18} />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-bold text-white leading-tight">
              Screen off karke sunna hai?
            </p>
            <p className="text-[0.65rem] text-white/60 leading-tight mt-0.5">
              Get VybZ Android App • Background play • 11MB
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleSoftDismiss}
          className="text-white/40 hover:text-white p-1"
          aria-label="Dismiss"
        >
          <X size={15} />
        </button>
      </div>

      <div className="mt-2.5 flex items-center justify-between gap-2 pt-2 border-t border-white/5">
        <button
          type="button"
          onClick={handlePermanentDismiss}
          className="text-[0.62rem] text-white/50 hover:text-amber-300 flex items-center gap-1 transition-colors"
        >
          <Check size={11} className="text-emerald-400" />
          <span>Already have it? Don't show</span>
        </button>

        <button
          type="button"
          onClick={handleDownload}
          className="flex items-center gap-1.5 rounded-full bg-gradient-to-r from-amber-400 to-orange-500 px-3 py-1 text-xs font-bold text-black shadow hover:scale-105 active:scale-95 transition-transform"
        >
          <Download size={12} />
          <span>Get Free App</span>
        </button>
      </div>
    </aside>
  );
}
