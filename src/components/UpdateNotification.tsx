import { useEffect, useState, useCallback } from 'react';
import { Sparkles, Zap, X, RefreshCw } from 'lucide-react';
import { VYBZ_WEB_BUILD_ID } from '../generatedBuildInfo';

function parseVersionNumbers(v: string): number[] {
  return (v || '').split('.').map((p) => parseInt(p, 10) || 0);
}

function isNewerVersion(current: string, target: string): boolean {
  const c = parseVersionNumbers(current);
  const t = parseVersionNumbers(target);
  for (let i = 0; i < Math.max(c.length, t.length); i++) {
    const cv = c[i] || 0;
    const tv = t[i] || 0;
    if (tv > cv) return true;
    if (tv < cv) return false;
  }
  return false;
}

export default function UpdateNotification() {
  const [hasApkUpdate, setHasApkUpdate] = useState(false);
  const [hasOtaUpdate, setHasOtaUpdate] = useState(false);
  const [otaTargetBuildId, setOtaTargetBuildId] = useState<string>('');
  const [otaDismissed, setOtaDismissed] = useState(false);
  const [isApplyingOta, setIsApplyingOta] = useState(false);
  const [apkTargetVersion, setApkTargetVersion] = useState('3.5.2');
  const [apkDownloadUrl, setApkDownloadUrl] = useState('https://vybzmusic.online/vybz.apk');
  const [isUpdating, setIsUpdating] = useState(false);
  const [dismissedSession, setDismissedSession] = useState(false);
  const [promptCount, setPromptCount] = useState(1);

  // Live version + Instant OTA Web-Sync check (runs on both APK and Web/PWA)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    // Skip OTA check on localhost dev server
    const isLocalhost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    const ua = navigator.userAgent;
    const isVybZApp = /VybZApp/i.test(ua) || Boolean((window as unknown as { VybZNative?: unknown }).VybZNative);

    // Detect installed version via native bridge first, fallback to UserAgent
    let installed = '3.5.2';
    if (typeof (window as any).VybZNative?.getAppVersion === 'function') {
      try {
        const nativeV = (window as any).VybZNative.getAppVersion();
        if (nativeV) installed = nativeV;
      } catch {}
    } else {
      const match = ua.match(/VybZApp\/([\d.]+)/);
      if (match && match[1]) {
        installed = match[1];
      }
    }

    const checkLiveVersion = async () => {
      if (isLocalhost) return;
      try {
        let res = await fetch(`/api/apk-version?t=${Date.now()}`, {
          cache: 'no-store',
          headers: {
            'Cache-Control': 'no-cache, no-store, must-revalidate',
            Pragma: 'no-cache',
          },
        }).catch(() => null);

        if (!res || !res.ok) {
          res = await fetch(`/version.json?t=${Date.now()}`, {
            cache: 'no-store',
            headers: {
              'Cache-Control': 'no-cache, no-store, must-revalidate',
              Pragma: 'no-cache',
            },
          }).catch(() => null);
        }

        if (!res || !res.ok) return;
        const data = await res.json();

        // 1. Check Native APK Version bump (only inside VybZ Android App)
        if (isVybZApp && data?.latestVersion) {
          const target = data.latestVersion;
          setApkTargetVersion(target);
          if (data.apkUrl) setApkDownloadUrl(data.apkUrl);

          const needsUpdate = isNewerVersion(installed, target);
          if (needsUpdate) {
            const countKey = `vybz_apk_prompt_count_v${target}`;
            const currentCount = parseInt(localStorage.getItem(countKey) || '1', 10);
            setPromptCount(currentCount);
            const sessionDismissedKey = `vybz_apk_sess_dismissed_v${target}`;
            const isSessionDismissed = sessionStorage.getItem(sessionDismissedKey) === 'true';
            setDismissedSession(isSessionDismissed);
            setHasApkUpdate(true);
            return;
          } else {
            setHasApkUpdate(false);
          }
        }

        // 2. Instant OTA Web-Sync check (loads latest web/UI build inside APK or PWA without APK download)
        const remoteBuildId = data?.webBuildId ? String(data.webBuildId) : '';
        const alreadyAttempted =
          sessionStorage.getItem('vybz_ota_reloaded_build') === remoteBuildId;
        if (
          remoteBuildId &&
          remoteBuildId !== '0' &&
          VYBZ_WEB_BUILD_ID !== '0' &&
          remoteBuildId !== VYBZ_WEB_BUILD_ID &&
          !alreadyAttempted
        ) {
          setOtaTargetBuildId(remoteBuildId);
          setHasOtaUpdate(true);
        }
      } catch (err) {
        console.warn('[UpdateNotification] Live version check:', err);
      }
    };

    checkLiveVersion();
    const handleVis = () => {
      if (document.visibilityState === 'visible') {
        checkLiveVersion();
      }
    };
    document.addEventListener('visibilitychange', handleVis);
    return () => document.removeEventListener('visibilitychange', handleVis);
  }, []);

  // 1-Click Instant OTA Refresh (clears stale ServiceWorker/CacheStorage and reloads latest build)
  const handleApplyOtaUpdate = useCallback(async () => {
    setIsApplyingOta(true);
    try {
      if (otaTargetBuildId) {
        sessionStorage.setItem('vybz_ota_reloaded_build', otaTargetBuildId);
      }
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(
          regs.map(async (reg) => {
            if (reg.waiting) {
              reg.waiting.postMessage({ type: 'SKIP_WAITING' });
            }
            await reg.update().catch(() => {});
          })
        );
      }
    } catch {}

    const url = new URL(window.location.href);
    url.searchParams.set('v', otaTargetBuildId || String(Date.now()));
    window.location.replace(url.toString());
  }, [otaTargetBuildId]);

  // Handle Dismiss (Increments the Dynamic Count for next app launch)
  const handleDismiss = useCallback(() => {
    setDismissedSession(true);
    try {
      const countKey = `vybz_apk_prompt_count_v${apkTargetVersion}`;
      const nextCount = promptCount + 1;
      localStorage.setItem(countKey, nextCount.toString());
      setPromptCount(nextCount);
      sessionStorage.setItem(`vybz_apk_sess_dismissed_v${apkTargetVersion}`, 'true');
    } catch {}
  }, [apkTargetVersion, promptCount]);

  // Trigger classic website / browser APK download
  const handleTriggerUpdate = useCallback(() => {
    setIsUpdating(true);

    try {
      sessionStorage.setItem(`vybz_apk_sess_dismissed_v${apkTargetVersion}`, 'true');
    } catch {}

    const downloadTarget = apkDownloadUrl || 'https://vybzmusic.online/vybz.apk';

    if (typeof (window as any).VybZNative?.downloadApk === 'function') {
      try {
        (window as any).VybZNative.downloadApk(downloadTarget);
        setTimeout(() => setIsUpdating(false), 2500);
        return;
      } catch {}
    }

    try {
      window.location.href = downloadTarget;
    } catch {}

    setTimeout(() => {
      setIsUpdating(false);
    }, 2500);
  }, [apkDownloadUrl, apkTargetVersion]);

  if (!hasApkUpdate && hasOtaUpdate && !otaDismissed) {
    return (
      <aside
        aria-label="New web update available"
        className="fixed top-3 left-1/2 -translate-x-1/2 z-[9999] w-[92vw] max-w-sm pointer-events-auto animate-fade-in"
      >
        <div className="flex items-center justify-between gap-2.5 rounded-2xl border border-amber-400/45 bg-[#0e1420]/95 px-3.5 py-2.5 text-white shadow-[0_14px_40px_rgba(0,0,0,0.85)] backdrop-blur-md">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-amber-400/15 text-amber-400 border border-amber-400/30">
              <RefreshCw size={15} className={isApplyingOta ? 'animate-spin' : ''} />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-bold text-white leading-tight truncate">
                Nayi Vibe Ready Hai ⚡
              </p>
              <p className="text-[11px] text-white/60 leading-tight truncate mt-0.5">
                Latest build 1 click me load karein
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleApplyOtaUpdate}
              disabled={isApplyingOta}
              className="rounded-full bg-gradient-to-r from-amber-400 to-orange-500 px-3 py-1.5 text-[11px] font-black text-black shadow hover:brightness-110 active:scale-95 transition-all cursor-pointer disabled:opacity-70"
            >
              {isApplyingOta ? 'Updating...' : 'Update'}
            </button>
            <button
              type="button"
              onClick={() => setOtaDismissed(true)}
              aria-label="Dismiss update banner"
              className="grid size-7 place-items-center rounded-full text-white/45 hover:bg-white/10 hover:text-white transition-colors"
            >
              <X size={14} />
            </button>
          </div>
        </div>
      </aside>
    );
  }

  if (!hasApkUpdate) return null;

  // ========================================================
  // DYNAMIC 1, 2, 3 CONTENT SETUP (Honest Website Download Flow)
  // ========================================================
  let modalTitle = '✦ Nayi Vibe Ready Hai 🎧';
  let modalSubtitle = 'Thoda extra sukoon aur makkhan playback add kiya hai.';
  let primaryBtn = 'Chalo Lagayein ⚡';
  let secondaryBtn = 'Baad Me';

  if (promptCount === 2) {
    modalTitle = '✦ Thoda Aur Smooth Banayein? ✨';
    modalSubtitle = 'Naya version aaya hai — bas ek tap ki deri hai.';
    primaryBtn = '⚡ Update Karo';
    secondaryBtn = 'Abhi Gaana Suno';
  } else if (promptCount === 3) {
    modalTitle = '✦ Chhota Upgrade, Badi Vibe ☕';
    modalSubtitle = 'Ek tap me aur fresh ho jayega VybZ.';
    primaryBtn = '1 Tap Me Update ⚡';
    secondaryBtn = 'Rehne Do';
  }

  // ========================================================
  // CASE A: 4th TIME ONWARDS (PERSISTENT GLOWING TOP BADGE)
  // Non-intrusive: Never blocks screen, music flows 100%
  // ========================================================
  if (promptCount >= 4) {
    return (
      <aside
        aria-label="App update available"
        className="fixed top-2.5 sm:top-3.5 left-1/2 -translate-x-1/2 z-[9999] pointer-events-auto animate-fade-in"
      >
        <button
          type="button"
          onClick={handleTriggerUpdate}
          className="group relative flex items-center gap-2 rounded-full border border-amber-400/60 bg-gradient-to-r from-amber-500/20 via-orange-500/25 to-amber-500/20 px-4 py-1.5 text-xs font-bold text-amber-300 shadow-[0_8px_25px_rgba(245,158,11,0.4)] backdrop-blur-md transition-all hover:border-amber-300 hover:scale-105 active:scale-95 cursor-pointer"
        >
          <span className="relative flex size-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-75" />
            <span className="relative inline-flex size-2 rounded-full bg-amber-400" />
          </span>
          <span className="tracking-wide">✦ Nayi Vibe Aayi Hai • Tap karo ⚡</span>
        </button>
      </aside>
    );
  }

  // ========================================================
  // CASE B: 1st, 2nd, 3rd GENTLE CENTER REMINDER POPUP
  // ========================================================
  if (dismissedSession) {
    return (
      <aside
        aria-label="App update available"
        className="fixed top-2.5 sm:top-3.5 left-1/2 -translate-x-1/2 z-[9999] pointer-events-auto animate-fade-in"
      >
        <button
          type="button"
          onClick={handleTriggerUpdate}
          className="group relative flex items-center gap-2 rounded-full border border-amber-400/40 bg-black/60 px-3.5 py-1 text-[11px] font-bold text-amber-300/90 shadow-md backdrop-blur-md transition-all hover:border-amber-300 active:scale-95 cursor-pointer"
        >
          <Sparkles size={11} className="text-amber-400 animate-spin" />
          <span>✦ Nayi Vibe Ready Hai • Tap karo ⚡</span>
        </button>
      </aside>
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="dynamic-update-title"
      aria-describedby="dynamic-update-desc"
      className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in select-none"
    >
      <div className="relative w-full max-w-[340px] sm:max-w-[380px] rounded-3xl border border-amber-400/40 bg-gradient-to-b from-[#121826] to-[#080c14] p-6 text-center shadow-[0_20px_60px_rgba(0,0,0,0.95)]">
        {/* Close Button */}
        <button
          type="button"
          onClick={handleDismiss}
          className="absolute top-3.5 right-3.5 grid size-7 place-items-center rounded-full bg-white/10 text-white/60 hover:bg-white/20 hover:text-white transition-colors cursor-pointer"
          aria-label="Close"
        >
          <X size={15} />
        </button>

        {/* Ambient Gold Glow Behind Icon */}
        <div className="pointer-events-none absolute -top-16 left-1/2 -translate-x-1/2 size-40 rounded-full bg-amber-400/25 blur-3xl" />

        {/* Glowing Logo Icon */}
        <div className="relative mx-auto mb-3.5 flex size-14 items-center justify-center rounded-2xl border border-amber-400/40 bg-amber-400/10 shadow-[0_0_25px_rgba(245,158,11,0.3)]">
          <img src="/logo.png" alt="VybZ Music" className="size-10 object-contain drop-shadow" />
          <span className="absolute -bottom-1 -right-1 flex size-5 items-center justify-center rounded-full bg-gradient-to-tr from-amber-400 to-orange-500 text-black shadow-md">
            <Zap size={11} fill="currentColor" />
          </span>
        </div>

        {/* Heading */}
        <h2 id="dynamic-update-title" className="text-lg sm:text-xl font-black text-white leading-snug">
          {modalTitle}
        </h2>

        {/* Subtitle */}
        <p id="dynamic-update-desc" className="mt-1.5 text-xs sm:text-sm text-white/70 leading-relaxed">
          {modalSubtitle}
        </p>

        {/* Primary Action Button */}
        <div className="mt-5 space-y-2">
          <button
            type="button"
            onClick={handleTriggerUpdate}
            disabled={isUpdating}
            className="group relative flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 via-orange-400 to-amber-500 py-3 text-sm font-black text-black shadow-[0_8px_25px_rgba(245,158,11,0.4)] transition hover:brightness-110 active:scale-95 cursor-pointer disabled:opacity-70"
          >
            <span>{isUpdating ? 'Opening Download...' : primaryBtn}</span>
          </button>

          {/* Secondary Dismiss Button */}
          <button
            type="button"
            onClick={handleDismiss}
            className="w-full py-2 text-xs font-semibold text-white/50 hover:text-white/80 transition-colors cursor-pointer"
          >
            {secondaryBtn}
          </button>
        </div>
      </div>
    </div>
  );
}
