/// <reference types="youtube" />
import { useEffect, useRef, useCallback } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { usePlayerStore } from '../store/playerStore';
import { fetchRelatedVibeQueue, getLocalVibeTracks, isDuplicateSong } from '../utils/vibeRecommender';
import { getStoredPlaybackState, saveStoredPlaybackState } from '../utils/localStorageHelper';
import { trackEvent } from '../utils/analytics';

export interface QueueTrack {
  id: string;
  title: string;
  artist: string;
  thumbnail: string;
  duration?: string | number;
}

export function parseDurationToSeconds(d?: string | number): number {
  if (d === undefined || d === null) return 0;
  if (typeof d === 'number') return isFinite(d) && d > 0 ? d : 0;
  if (typeof d !== 'string') return 0;
  const cleaned = d.trim();
  if (!cleaned) return 0;
  const parts = cleaned.split(':').map((p) => Number(p));
  if (parts.some((n) => isNaN(n))) return 0;
  if (parts.length === 3) {
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  }
  if (parts.length === 2) {
    return parts[0] * 60 + parts[1];
  }
  if (parts.length === 1) {
    return parts[0];
  }
  return 0;
}

declare global {
  interface Window {
    onYouTubeIframeAPIReady: () => void;
  }
}

let apiLoaded = false;
let apiLoading = false;
let apiPromise: Promise<void> | null = null;

function loadYouTubeAPI(): Promise<void> {
  if (typeof window !== 'undefined' && window.YT && window.YT.Player) {
    apiLoaded = true;
    apiLoading = false;
    return Promise.resolve();
  }
  if (apiLoaded) return Promise.resolve();
  if (apiLoading && apiPromise) return apiPromise;

  apiLoading = true;
  apiPromise = new Promise((res, rej) => {
    let settled = false;
    const timeoutId = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      apiLoading = false;
      apiPromise = null;
      rej(new Error('YouTube IFrame API load timeout'));
    }, 8000);

    const prevReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      try {
        prevReady?.();
      } catch {}
      if (settled) return;
      settled = true;
      window.clearTimeout(timeoutId);
      apiLoaded = true;
      apiLoading = false;
      res();
    };

    const existing = document.querySelector('script[src*="youtube.com/iframe_api"]');
    if (!existing) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      tag.async = true;
      tag.onerror = () => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timeoutId);
        apiLoading = false;
        apiPromise = null;
        rej(new Error('Failed to load YouTube IFrame API'));
      };
      document.head.appendChild(tag);
    }
  });
  return apiPromise;
}

export function useYouTube(containerRef: React.RefObject<HTMLDivElement | null>) {
  const playerRef = useRef<YT.Player | null>(null);
  const isReadyRef = useRef(false);
  const intervalRef = useRef<number | null>(null);
  const lastSavedTimeRef = useRef<number>(0);
  const activeCustomTrackRef = useRef<{
    videoId: string;
    title: string;
    artist: string;
    thumbnail: string;
    duration?: string | number;
  } | null>(null);
  const queueRef = useRef<QueueTrack[]>([]);
  const queueIndexRef = useRef<number>(-1);
  const isVibeRadioModeRef = useRef<boolean>(false);
  const playNextTrackRef = useRef<() => void>(() => {});
  const playPrevTrackRef = useRef<() => void>(() => {});
  const setupMediaSessionHandlersRef = useRef<() => void>(() => {});
  const lastPrevTapTimeRef = useRef<number>(0);
  const userIntentPlayingRef = useRef<boolean>(false);
  const lastPositionRef = useRef<number>(0);
  const failedTrackIdsRef = useRef<Set<string>>(new Set());
  const verifiedTrackIdsRef = useRef<Set<string>>(new Set());
  const autoAdvancedTrackRef = useRef<string>('');
  const loadingWatchdogRef = useRef<number | null>(null);
  const igUnlockTimerRef = useRef<number | null>(null);
  const wasPlayingBeforeHideRef = useRef<boolean>(false);

  const scheduleLoadingWatchdog = useCallback(() => {
    if (loadingWatchdogRef.current) window.clearTimeout(loadingWatchdogRef.current);
    if (igUnlockTimerRef.current) window.clearTimeout(igUnlockTimerRef.current);

    loadingWatchdogRef.current = window.setTimeout(() => {
      usePlayerStore.getState().setIsLoading(false);
    }, 8000);

    // Only inside Instagram / Facebook in-app browsers: if playback is stuck in UNSTARTED (-1)
    // or CUED (5) after 2s (not actively buffering), clear the spinner so 1 tap plays instantly.
    const ua = typeof navigator !== 'undefined' ? navigator.userAgent || '' : '';
    const isMetaInApp = /Instagram|FBAN|FBAV/i.test(ua) && !ua.includes('VybZApp');
    if (isMetaInApp) {
      igUnlockTimerRef.current = window.setTimeout(() => {
        try {
          const st = playerRef.current?.getPlayerState?.();
          if (st === undefined || st === -1 || st === 5) {
            usePlayerStore.getState().setIsLoading(false);
          }
        } catch {
          usePlayerStore.getState().setIsLoading(false);
        }
      }, 2000);
    }
  }, []);
  const currentWorldRef = useRef(usePlayerStore.getState().currentWorld);
  const repeatModeRef = useRef(usePlayerStore.getState().repeatMode);
  const isShuffleRef = useRef(usePlayerStore.getState().isShuffle);
  const volumeRef = useRef(usePlayerStore.getState().volume);
  const isMutedRef = useRef(usePlayerStore.getState().isMuted);
  const pendingTrackRef = useRef<{
    videoId: string;
    title?: string;
    artist?: string;
    thumbnail?: string;
    contextQueue?: QueueTrack[];
    queueStartIndex?: number;
    isVibeRadioMode?: boolean;
    initialDuration?: string | number;
  } | null>(null);

  // Silent audio anchor & Screen WakeLock for continuous Web/PWA lock screen and background audio
  const silentAudioRef = useRef<HTMLAudioElement | null>(null);
  const wakeLockRef = useRef<any>(null);

  const requestWakeLock = useCallback(async () => {
    if (typeof window === 'undefined' || !('wakeLock' in navigator)) return;
    try {
      if (!wakeLockRef.current) {
        wakeLockRef.current = await (navigator as any).wakeLock.request('screen');
        wakeLockRef.current.addEventListener('release', () => {
          wakeLockRef.current = null;
        });
      }
    } catch {}
  }, []);

  const releaseWakeLock = useCallback(() => {
    try {
      if (wakeLockRef.current) {
        wakeLockRef.current.release().catch(() => {});
        wakeLockRef.current = null;
      }
    } catch {}
  }, []);

  // Throttled native Android sync: only fires IPC when track, play state, or like status actually changes
  const lastNativeUpdateRef = useRef<{ title: string; isPlaying: boolean; isLiked: boolean }>({
    title: '',
    isPlaying: false,
    isLiked: false,
  });

  const syncToNativeAndroid = useCallback(
    (
      isPlaying: boolean,
      title: string,
      artist: string,
      thumbnail: string,
      positionMs: number,
      durationMs: number,
      isLiked: boolean,
      force = false
    ) => {
      if (typeof window === 'undefined' || !(window as any).VybZNative?.updatePlayback) return;
      const last = lastNativeUpdateRef.current;
      if (!force && last.title === title && last.isPlaying === isPlaying && last.isLiked === isLiked) {
        return; // Zero IPC spam! Keep 60-120 FPS fluent scrolling
      }
      lastNativeUpdateRef.current = { title, isPlaying, isLiked };
      try {
        (window as any).VybZNative.updatePlayback(
          isPlaying,
          title || 'VybZ Music',
          artist || 'Ad-Free Indian Music',
          thumbnail || '',
          positionMs,
          durationMs,
          isLiked
        );
      } catch {}
    },
    []
  );

  const ensureSilentAudio = useCallback(() => {
    if (typeof window === 'undefined') return;
    // Instagram / Facebook in-app WebViews enforce single active audio focus; playing /silent.wav
    // steals focus from the YouTube iframe and causes immediate PAUSED loops.
    const ua = typeof navigator !== 'undefined' ? navigator.userAgent || '' : '';
    if (/Instagram|FBAN|FBAV/i.test(ua) && !ua.includes('VybZApp')) return;
    try {
      if (!silentAudioRef.current) {
        const existing = document.getElementById('vybz-ios-audio-anchor') as HTMLAudioElement | null;
        if (existing) {
          silentAudioRef.current = existing;
        } else {
          const a = document.createElement('audio');
          a.src = '/silent.wav';
          a.loop = true;
          a.preload = 'auto';
          (a as any).playsInline = true;
          (a as any).webkitPlaysInline = true;
          a.setAttribute('playsinline', 'true');
          a.setAttribute('webkit-playsinline', 'true');
          a.style.position = 'fixed';
          a.style.width = '1px';
          a.style.height = '1px';
          a.style.opacity = '0.01';
          a.style.pointerEvents = 'none';
          a.style.bottom = '0';
          a.style.right = '0';
          document.body.appendChild(a);
          silentAudioRef.current = a;
        }
      }
      silentAudioRef.current.volume = 0.05;
      silentAudioRef.current.play().catch(() => {});
      requestWakeLock();
    } catch {}
  }, [requestWakeLock]);

  const pauseSilentAudio = useCallback(() => {
    try {
      silentAudioRef.current?.pause();
      releaseWakeLock();
    } catch {}
  }, [releaseWakeLock]);

  const {
    currentWorld,
    isShuffle,
    repeatMode,
    volume,
    isMuted,
    isPlaying,
    setIsPlaying,
    setIsLoading,
    setCurrentTime,
    setDuration,
    setTrackInfo,
    setPlaybackQueue,
  } = usePlayerStore(
    useShallow((s) => ({
      currentWorld: s.currentWorld,
      isShuffle: s.isShuffle,
      repeatMode: s.repeatMode,
      volume: s.volume,
      isMuted: s.isMuted,
      isPlaying: s.isPlaying,
      setIsPlaying: s.setIsPlaying,
      setIsLoading: s.setIsLoading,
      setCurrentTime: s.setCurrentTime,
      setDuration: s.setDuration,
      setTrackInfo: s.setTrackInfo,
      setPlaybackQueue: s.setPlaybackQueue,
    }))
  );

  currentWorldRef.current = currentWorld;
  repeatModeRef.current = repeatMode;
  isShuffleRef.current = isShuffle;
  volumeRef.current = volume;
  isMutedRef.current = isMuted;

  // Persists current song and playback progress to localStorage
  const persistState = useCallback(() => {
    const p = playerRef.current;
    let cur = lastPositionRef.current;
    try {
      const pCur = p?.getCurrentTime?.();
      if (typeof pCur === 'number' && isFinite(pCur) && pCur > 0) {
        cur = pCur;
        lastPositionRef.current = pCur;
      }
    } catch {}

    let dur = 0;
    try {
      const pDur = p?.getDuration?.();
      if (typeof pDur === 'number' && isFinite(pDur) && pDur > 0) {
        dur = pDur;
      }
    } catch {}

    const store = usePlayerStore.getState();
    const custom = activeCustomTrackRef.current;
    const trackId = custom?.videoId || store.currentTrackId || '';
    const title = custom?.title || store.trackTitle || '';
    const artist = custom?.artist || store.trackArtist || '';
    const thumb = custom?.thumbnail || store.trackThumbnail || '';

    if (trackId) {
      saveStoredPlaybackState({
        currentTrackId: trackId,
        sourceUrl: `https://www.youtube.com/watch?v=${trackId}`,
        trackTitle: title,
        trackArtist: artist,
        trackThumbnail: thumb,
        currentTime: Math.max(0, cur),
        duration: Math.max(0, dur || store.duration),
        isPlaying: userIntentPlayingRef.current,
        volume: store.volume,
        isMuted: store.isMuted,
        repeatMode: store.repeatMode,
        isShuffle: store.isShuffle,
        viewMode: store.viewMode,
        currentWorldId: store.currentWorldId,
        queue: queueRef.current,
        queueIndex: Math.max(0, queueIndexRef.current),
        isVibeRadioMode: isVibeRadioModeRef.current,
      });
      lastSavedTimeRef.current = cur;
    }
  }, []);

  // Sync Android/iOS lock screen & notification controls
  const syncMediaSession = useCallback(
    (title: string, artist: string, thumbnail: string, duration?: number, currentTime?: number) => {
      if (typeof window === 'undefined' || !('mediaSession' in navigator)) return;
      try {
        const ms = navigator.mediaSession;
        ms.metadata = new MediaMetadata({
          title: title || 'vybz music',
          artist: artist || 'Indian Melodies',
          album: 'vybz',
          artwork: [
            { src: thumbnail, sizes: '96x96', type: 'image/jpeg' },
            { src: thumbnail, sizes: '128x128', type: 'image/jpeg' },
            { src: thumbnail, sizes: '192x192', type: 'image/png' },
            { src: thumbnail, sizes: '256x256', type: 'image/jpeg' },
            { src: thumbnail, sizes: '384x384', type: 'image/jpeg' },
            { src: thumbnail, sizes: '512x512', type: 'image/png' },
          ],
        });

        ms.playbackState = userIntentPlayingRef.current ? 'playing' : 'paused';

        if (
          typeof ms.setPositionState === 'function' &&
          duration !== undefined &&
          duration > 0 &&
          currentTime !== undefined &&
          currentTime <= duration
        ) {
          try {
            ms.setPositionState({
              duration,
              playbackRate: 1,
              position: Math.max(0, currentTime),
            });
          } catch {}
        }

        // Re-assert action handlers on every track update so Bluetooth AVRCP and Lockscreen controls stay active
        setupMediaSessionHandlersRef.current?.();

        // Sync to Native Android APK MediaNotification (Spotify style)
        const isLiked = usePlayerStore.getState().likedSongs.some((s) => s.title === title);
        syncToNativeAndroid(
          userIntentPlayingRef.current,
          title || 'VybZ Music',
          artist || 'Ad-Free Indian Music',
          thumbnail || '',
          Math.floor((currentTime || 0) * 1000),
          Math.floor((duration || 0) * 1000),
          isLiked
        );
      } catch {}
    },
    []
  );

  // Syncs exact time & duration from YouTube player, saves progress, and updates lock-screen scrubber
  const syncPlayerTimes = useCallback(() => {
    const player = playerRef.current;
    if (!player) return;
    try {
      const cur = player.getCurrentTime?.() ?? 0;
      const dur = player.getDuration?.() ?? 0;
      if (typeof cur === 'number' && isFinite(cur)) {
        if (cur > 0) {
          // If track is near the very end (> duration - 1.5s), don't store near-end position as resume point
          if (dur > 0 && cur >= dur - 1.5) {
            lastPositionRef.current = 0;
          } else {
            lastPositionRef.current = cur;
          }
          setCurrentTime(cur);

          // Periodically persist playback progress to localStorage (every 2s to avoid transition jank)
          if (Math.abs(cur - lastSavedTimeRef.current) >= 2) {
            persistState();
          }

          // Skip trailing YouTube outro silence for snappier queue transition
          const curTrackId = activeCustomTrackRef.current?.videoId || usePlayerStore.getState().currentTrackId;
          if (
            dur > 30 &&
            cur >= dur - 0.6 &&
            userIntentPlayingRef.current &&
            curTrackId &&
            autoAdvancedTrackRef.current !== curTrackId
          ) {
            autoAdvancedTrackRef.current = curTrackId;
            playNextTrackRef.current();
            return;
          }
        } else if (lastPositionRef.current <= 1) {
          setCurrentTime(0);
        }
      }
      if (typeof dur === 'number' && isFinite(dur) && dur > 0) {
        setDuration(dur);
      }

      // Update MediaSession lock-screen timeline scrubber
      if (
        typeof window !== 'undefined' &&
        'mediaSession' in navigator &&
        typeof navigator.mediaSession.setPositionState === 'function' &&
        dur > 0 &&
        cur <= dur
      ) {
        try {
          navigator.mediaSession.setPositionState({
            duration: dur,
            playbackRate: 1,
            position: Math.max(0, cur),
          });
        } catch {}
      }
    } catch {}
  }, [setCurrentTime, setDuration, persistState]);

  // Periodic progress tracker (250ms for smooth progress bar and instant accurate duration)
  const startProgressInterval = useCallback(() => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    syncPlayerTimes();
    intervalRef.current = window.setInterval(syncPlayerTimes, 250);
  }, [syncPlayerTimes]);

  const stopProgressInterval = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  // Reads track info from YouTube player and syncs Zustand store
  const updateTrackMeta = useCallback(() => {
    const player = playerRef.current;
    if (!player) return;

    try {
      // 1. If playing a searched or custom selected track, keep its identity intact!
      if (activeCustomTrackRef.current) {
        const custom = activeCustomTrackRef.current;
        let videoId = custom.videoId;
        let title = custom.title;
        let artist = custom.artist;

        try {
          const data = player.getVideoData?.() as { title?: string; author?: string; video_id?: string } | undefined;
          if (data?.title && (!title || title === 'Playing Song')) {
            title = data.title.trim();
          }
          if (data?.author && (!artist || artist === 'YouTube Music')) {
            artist = data.author.trim();
          }
          if (data?.video_id) {
            videoId = data.video_id;
          }
        } catch {}

        const thumbnail = custom.thumbnail || (videoId ? `https://img.youtube.com/vi/${videoId}/mqdefault.jpg` : '');
        const curIdx = Math.max(0, queueIndexRef.current);
        const totalTracks = Math.max(1, queueRef.current.length || 1);
        setTrackInfo(curIdx, totalTracks, title, artist, thumbnail, videoId);
        syncMediaSession(title, artist, thumbnail);
        return;
      }

      // 2. Otherwise playing an ambient world station playlist
      const world = currentWorldRef.current;
      const index = typeof player.getPlaylistIndex === 'function' ? player.getPlaylistIndex() : 0;
      const playlist = typeof player.getPlaylist === 'function' ? player.getPlaylist() : [];
      const safeIndex = Math.max(0, index >= 0 ? index : 0);
      const fallbackTrack = world.tracks?.[safeIndex] || world.tracks?.[0];

      let rawTitle = '';
      let rawArtist = '';
      let videoId = fallbackTrack?.id || '';

      try {
        const data = player.getVideoData?.() as { title?: string; author?: string; video_id?: string } | undefined;
        if (data?.title) rawTitle = data.title.trim();
        if (data?.author) rawArtist = data.author.trim();
        if (data?.video_id) videoId = data.video_id;
      } catch {}

      const totalTracks = Array.isArray(playlist) && playlist.length > 0 ? playlist.length : world.tracks?.length || 1;
      const title = rawTitle && rawTitle !== '' ? rawTitle : fallbackTrack?.title || world.nameHindi;
      const artist = rawArtist && rawArtist !== '' ? `${rawArtist} • ${safeIndex + 1}/${totalTracks}` : fallbackTrack?.artist || world.name;
      const thumbnail = videoId ? `https://img.youtube.com/vi/${videoId}/mqdefault.jpg` : world.bg;

      if (fallbackTrack) {
        queueIndexRef.current = safeIndex;
        activeCustomTrackRef.current = {
          videoId,
          title,
          artist,
          thumbnail,
        };
      }

      setTrackInfo(safeIndex, totalTracks, title, artist, thumbnail, videoId);
      syncMediaSession(title, artist, thumbnail);
    } catch {}
  }, [setTrackInfo, syncMediaSession]);

  // Setup mobile lifecycle (visibilitychange, pagehide, beforeunload) and MediaSession action handlers
  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Visibility change handler for mobile browsers (switching to WhatsApp, pressing Home, locking phone)
    const handleVisibilityChange = () => {
      const p = playerRef.current;
      if (document.hidden) {
        if (userIntentPlayingRef.current) {
          // Both in APK and Web/PWA: Keep audio playing continuously in background!
          ensureSilentAudio();
          // YouTube triggers pause inside its iframe upon visibility change.
          // Re-assert playVideo with small delays to counteract YouTube's internal hidden pause:
          setTimeout(() => {
            if (userIntentPlayingRef.current) {
              try {
                playerRef.current?.playVideo();
              } catch {}
            }
          }, 100);
          setTimeout(() => {
            if (userIntentPlayingRef.current) {
              try {
                playerRef.current?.playVideo();
              } catch {}
            }
          }, 350);
          return;
        }
        // App minimized while paused
        if (p) {
          try {
            const cur = p.getCurrentTime?.() ?? 0;
            if (cur > 0) {
              lastPositionRef.current = cur;
            }
          } catch {}
        }
        persistState();
      } else {
        // User came back to the app!
        requestWakeLock();
        if (p && (wasPlayingBeforeHideRef.current || userIntentPlayingRef.current)) {
          try {
            const cur = p.getCurrentTime?.() ?? 0;
            const targetPos = lastPositionRef.current;
            // If the player got reset to 0 by Chrome background suspension, restore exact position!
            if (
              targetPos > 1 &&
              (cur < 1 || Math.abs(cur - targetPos) > 3)
            ) {
              p.seekTo(targetPos, true);
            }
            p.playVideo();
            setIsPlaying(true);
            userIntentPlayingRef.current = true;
          } catch {}
        }
      }
    };

    const handlePageHide = () => {
      persistState();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', handlePageHide);
    window.addEventListener('beforeunload', handlePageHide);

    // Setup MediaSession action handlers (Android/iOS lock screen, Bluetooth earbuds & notification controls)
    const setupMediaSessionHandlers = () => {
      if (typeof window === 'undefined' || !('mediaSession' in navigator)) return;
      const ms = navigator.mediaSession;
      const safeSetHandler = (action: MediaSessionAction, handler: MediaSessionActionHandler | null) => {
        try {
          ms.setActionHandler(action, handler);
        } catch {}
      };

      safeSetHandler('play', () => {
        userIntentPlayingRef.current = true;
        wasPlayingBeforeHideRef.current = true;
        ensureSilentAudio();
        try {
          playerRef.current?.playVideo();
        } catch {}
        setIsPlaying(true);
        ms.playbackState = 'playing';
      });

      safeSetHandler('pause', () => {
        userIntentPlayingRef.current = false;
        wasPlayingBeforeHideRef.current = false;
        pauseSilentAudio();
        try {
          playerRef.current?.pauseVideo();
        } catch {}
        setIsPlaying(false);
        ms.playbackState = 'paused';
        persistState();
      });

      safeSetHandler('nexttrack', () => {
        userIntentPlayingRef.current = true;
        wasPlayingBeforeHideRef.current = true;
        ensureSilentAudio();
        try {
          playNextTrackRef.current();
        } catch (e) {
          console.error('Earbuds/MediaSession nexttrack error:', e);
        }
      });

      safeSetHandler('previoustrack', () => {
        userIntentPlayingRef.current = true;
        wasPlayingBeforeHideRef.current = true;
        ensureSilentAudio();
        try {
          playPrevTrackRef.current();
        } catch (e) {
          console.error('Earbuds/MediaSession previoustrack error:', e);
        }
      });

      // Bluetooth Earphones / Headsets seekforward (fast-forward or 10s skip)
      safeSetHandler('seekforward', (details) => {
        const p = playerRef.current;
        if (!p) return;
        const skip = details?.seekOffset || 10;
        try {
          const cur = p.getCurrentTime?.() ?? 0;
          const dur = p.getDuration?.() ?? 0;
          const target = dur > 0 ? Math.min(dur, cur + skip) : cur + skip;
          lastPositionRef.current = target;
          setCurrentTime(target);
          p.seekTo(target, true);
          persistState();
        } catch {}
      });

      // Bluetooth Earphones / Headsets seekbackward (rewind or 10s rewind)
      safeSetHandler('seekbackward', (details) => {
        const p = playerRef.current;
        if (!p) return;
        const skip = details?.seekOffset || 10;
        try {
          const cur = p.getCurrentTime?.() ?? 0;
          const target = Math.max(0, cur - skip);
          lastPositionRef.current = target;
          setCurrentTime(target);
          p.seekTo(target, true);
          persistState();
        } catch {}
      });

      safeSetHandler('seekto', (details) => {
        if (details.seekTime !== undefined && details.seekTime !== null) {
          const p = playerRef.current;
          if (p) {
            try {
              lastPositionRef.current = details.seekTime;
              setCurrentTime(details.seekTime);
              p.seekTo(details.seekTime, true);
              persistState();
            } catch {}
          }
        }
      });

      safeSetHandler('stop', () => {
        userIntentPlayingRef.current = false;
        wasPlayingBeforeHideRef.current = false;
        try {
          playerRef.current?.pauseVideo();
          playerRef.current?.seekTo(0, true);
        } catch {}
        setIsPlaying(false);
        ms.playbackState = 'none';
        persistState();
      });
    };

    setupMediaSessionHandlersRef.current = setupMediaSessionHandlers;
    setupMediaSessionHandlers();

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', handlePageHide);
      window.removeEventListener('beforeunload', handlePageHide);
      // Note: We deliberately do NOT nullify MediaSession handlers here so that
      // component re-renders do not detach Bluetooth AVRCP earbud controls!
    };
  }, [persistState, syncPlayerTimes, setIsPlaying, setCurrentTime]);

  // Expose global player controls for Android Native Media Notification (Spotify Style)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    (window as any).VybZPlayerControls = {
      play: () => {
        userIntentPlayingRef.current = true;
        wasPlayingBeforeHideRef.current = true;
        playerRef.current?.playVideo();
        setIsPlaying(true);
      },
      pause: () => {
        userIntentPlayingRef.current = false;
        wasPlayingBeforeHideRef.current = false;
        playerRef.current?.pauseVideo();
        setIsPlaying(false);
      },
      togglePlay: () => {
        const isPl = usePlayerStore.getState().isPlaying;
        if (isPl) {
          userIntentPlayingRef.current = false;
          wasPlayingBeforeHideRef.current = false;
          playerRef.current?.pauseVideo();
          setIsPlaying(false);
        } else {
          userIntentPlayingRef.current = true;
          wasPlayingBeforeHideRef.current = true;
          playerRef.current?.playVideo();
          setIsPlaying(true);
        }
      },
      next: () => {
        playNextTrackRef.current();
      },
      prev: () => {
        playPrevTrackRef.current();
      },
      seekTo: (sec: number) => {
        playerRef.current?.seekTo(sec, true);
        setCurrentTime(sec);
      },
      toggleLike: () => {
        const state = usePlayerStore.getState();
        if (state.currentTrackId && state.trackTitle) {
          const trackObj = {
            id: state.currentTrackId,
            title: state.trackTitle,
            artist: state.trackArtist,
            thumbnail: state.trackThumbnail,
          };
          state.toggleLike(trackObj);
          const isLikedNow = !state.likedSongs.some((s) => s.id === state.currentTrackId);
          syncToNativeAndroid(
            state.isPlaying,
            state.trackTitle,
            state.trackArtist,
            state.trackThumbnail,
            Math.floor(lastPositionRef.current * 1000),
            0,
            isLikedNow,
            true
          );
        }
      },
    };
  }, [setIsPlaying, setCurrentTime]);

  // Preload YouTube API immediately (non-blocking) and mount player after 150ms first paint
  useEffect(() => {
    let isCancelled = false;
    const container = containerRef.current;

    const apiBootPromise = loadYouTubeAPI().catch(() => {});

    const initTimer = window.setTimeout(() => {
      if (isCancelled || !container) return;
      apiBootPromise.then(() => {
        if (isCancelled || !container || !window.YT?.Player) return;

        container.innerHTML = '';
        const mountNode = document.createElement('div');
        mountNode.style.width = '100%';
        mountNode.style.height = '100%';
        container.appendChild(mountNode);

        const persisted = getStoredPlaybackState();
        const hasSavedTrack = !!(persisted && persisted.currentTrackId);
        const world = currentWorldRef.current;
        const trackIds = world.tracks?.map((t) => t.id) ?? [];
        const firstVideoId = hasSavedTrack ? persisted.currentTrackId : trackIds[0] || 'P1fIdFRnfqw';
        const startSec = hasSavedTrack ? Math.max(0, Math.floor(persisted.currentTime)) : 0;

        const playerOptions: YT.PlayerOptions = {
          width: '100%',
          height: '100%',
          videoId: firstVideoId,
          host: 'https://www.youtube.com',
          playerVars: {
            autoplay: 0 as YT.AutoPlay,
            playsinline: 1 as YT.PlaysInline,
            origin: typeof window !== 'undefined' ? window.location.origin : 'https://vybzmusic.online',
            rel: 0,
            controls: 0,
            disablekb: 1,
            fs: 0,
            modestbranding: 1,
            enablejsapi: 1,
            start: startSec,
          },
          events: {
            onReady: (e) => {
              if (isCancelled) return;
              playerRef.current = e.target;
              isReadyRef.current = true;

              try {
                e.target.setVolume(volumeRef.current);
                if (isMutedRef.current) {
                  e.target.mute();
                } else {
                  e.target.unMute();
                }
                if (isShuffleRef.current) {
                  e.target.setShuffle(true);
                }

                if (pendingTrackRef.current) {
                  const pt = pendingTrackRef.current;
                  pendingTrackRef.current = null;
                  playCustomVideoId(
                    pt.videoId,
                    pt.title,
                    pt.artist,
                    pt.thumbnail,
                    pt.contextQueue,
                    pt.queueStartIndex,
                    pt.isVibeRadioMode,
                    pt.initialDuration
                  );
                  return;
                }

                if (hasSavedTrack) {
                  // Restore custom track state and queue
                  activeCustomTrackRef.current = {
                    videoId: persisted.currentTrackId,
                    title: persisted.trackTitle,
                    artist: persisted.trackArtist,
                    thumbnail: persisted.trackThumbnail,
                    duration: persisted.duration,
                  };
                  if (persisted.queue && persisted.queue.length > 0) {
                    queueRef.current = persisted.queue;
                    queueIndexRef.current = persisted.queueIndex || 0;
                  }
                  isVibeRadioModeRef.current = persisted.isVibeRadioMode || false;
                  lastPositionRef.current = persisted.currentTime;

                  e.target.cueVideoById({
                    videoId: persisted.currentTrackId,
                    startSeconds: persisted.currentTime,
                  });

                  setTrackInfo(
                    persisted.queueIndex || 0,
                    persisted.queue?.length || 1,
                    persisted.trackTitle,
                    persisted.trackArtist,
                    persisted.trackThumbnail,
                    persisted.currentTrackId
                  );
                  setCurrentTime(persisted.currentTime);
                  if (persisted.duration > 0) {
                    setDuration(persisted.duration);
                  }
                  syncMediaSession(
                    persisted.trackTitle,
                    persisted.trackArtist,
                    persisted.trackThumbnail,
                    persisted.duration,
                    persisted.currentTime
                  );
                } else {
                  // Fresh session with no saved track: keep player idle with zero default song in BottomPlayer or Recent History
                  queueRef.current = [];
                  queueIndexRef.current = 0;
                  activeCustomTrackRef.current = null;
                }

                if (userIntentPlayingRef.current) {
                  e.target.playVideo();
                }
              } catch {}
            },
          onStateChange: (e: YT.OnStateChangeEvent) => {
            const state = e.data;
            syncPlayerTimes();
            if (state === window.YT.PlayerState.PLAYING) {
              if (loadingWatchdogRef.current) {
                window.clearTimeout(loadingWatchdogRef.current);
                loadingWatchdogRef.current = null;
              }
              if (igUnlockTimerRef.current) {
                window.clearTimeout(igUnlockTimerRef.current);
                igUnlockTimerRef.current = null;
              }
              setIsPlaying(true);
              setIsLoading(false);
              userIntentPlayingRef.current = true;
              if (typeof navigator !== 'undefined' && 'mediaSession' in navigator) {
                navigator.mediaSession.playbackState = 'playing';
              }
              const cur = playerRef.current?.getCurrentTime?.() ?? 0;
              const dur = playerRef.current?.getDuration?.() ?? 0;
              const ps = usePlayerStore.getState();
              const isLiked = ps.likedSongs.some((s) => s.id === ps.currentTrackId);
              syncToNativeAndroid(
                true,
                ps.trackTitle || 'VybZ Music',
                ps.trackArtist || 'Ad-Free Indian Music',
                ps.trackThumbnail || '',
                Math.floor(cur * 1000),
                Math.floor(dur * 1000),
                isLiked
              );
              startProgressInterval();
              updateTrackMeta();
              syncPlayerTimes();
              window.setTimeout(persistState, 0);

              // Pre-verify next queue track embeddability in background to avoid onError transition lag
              const nextIdx = queueIndexRef.current + 1;
              const nextItem = queueRef.current[nextIdx];
              if (
                nextItem &&
                nextItem.id &&
                !verifiedTrackIdsRef.current.has(nextItem.id) &&
                !failedTrackIdsRef.current.has(nextItem.id)
              ) {
                verifiedTrackIdsRef.current.add(nextItem.id);
                fetch(
                  `https://www.youtube.com/oembed?url=${encodeURIComponent(
                    `https://www.youtube.com/watch?v=${nextItem.id}`
                  )}&format=json`
                )
                  .then((r) => {
                    if (r.ok || r.status >= 500) return;
                    failedTrackIdsRef.current.add(nextItem.id);
                    const q = `${nextItem.title} ${nextItem.artist || ''} official audio`;
                    return fetch(`/api/search?q=${encodeURIComponent(q)}`)
                      .then((sr) => (sr.ok ? sr.json() : null))
                      .then((data) => {
                        const results: Array<{ id: string; title: string; thumbnail?: string }> =
                          data?.results || [];
                        const alt = results.find(
                          (x) => x.id && x.id !== nextItem.id && !failedTrackIdsRef.current.has(x.id)
                        );
                        if (alt && queueRef.current[nextIdx]?.id === nextItem.id) {
                          queueRef.current[nextIdx] = {
                            ...nextItem,
                            id: alt.id,
                            thumbnail: alt.thumbnail || nextItem.thumbnail,
                          };
                          setPlaybackQueue([...queueRef.current], queueIndexRef.current);
                        }
                      });
                  })
                  .catch(() => {});
              }
            } else if (state === window.YT.PlayerState.PAUSED) {
              if (userIntentPlayingRef.current) {
                // Keep playing in background when screen turns off or user switches apps (Both APK and Web/PWA!)
                if (document.hidden) {
                  ensureSilentAudio();
                  wasPlayingBeforeHideRef.current = true;
                  setTimeout(() => {
                    if (userIntentPlayingRef.current) {
                      try {
                        playerRef.current?.playVideo();
                      } catch {}
                    }
                  }, 120);
                  if (typeof navigator !== 'undefined' && 'mediaSession' in navigator) {
                    navigator.mediaSession.playbackState = 'playing';
                  }
                  return;
                }
              }

              pauseSilentAudio();
              if (typeof navigator !== 'undefined' && 'mediaSession' in navigator) {
                navigator.mediaSession.playbackState = 'paused';
              }
              const cur = playerRef.current?.getCurrentTime?.() ?? 0;
              const dur = playerRef.current?.getDuration?.() ?? 0;
              const ps = usePlayerStore.getState();
              const isLiked = ps.likedSongs.some((s) => s.id === ps.currentTrackId);
              syncToNativeAndroid(
                false,
                ps.trackTitle || 'VybZ Music',
                ps.trackArtist || 'Ad-Free Indian Music',
                ps.trackThumbnail || '',
                Math.floor(cur * 1000),
                Math.floor(dur * 1000),
                isLiked
              );
              if (document.hidden) {
                // Backgrounded by mobile browser (e.g. Home button pressed or switched to WhatsApp)
                // Record the intent and exact playback position; DO NOT spam playVideo in a loop!
                if (userIntentPlayingRef.current) {
                  wasPlayingBeforeHideRef.current = true;
                  try {
                    const cur = playerRef.current?.getCurrentTime?.() ?? 0;
                    if (cur > 0) lastPositionRef.current = cur;
                  } catch {}
                }
                persistState();
                return;
              }
              setIsPlaying(false);
              setIsLoading(false);
              syncPlayerTimes();
              stopProgressInterval();
              persistState();
            } else if (state === window.YT.PlayerState.BUFFERING) {
              setIsLoading(true);
              syncPlayerTimes();
            } else if (state === window.YT.PlayerState.CUED || state === -1) {
              if (userIntentPlayingRef.current) {
                try {
                  e.target.playVideo();
                } catch {}
              }
            } else if (state === window.YT.PlayerState.ENDED) {
              syncPlayerTimes();
              persistState();
              // Automatically seamlessly advance to the next track in queue or autoplay recommendations!
              playNextTrackRef.current();
            }
          },
          onError: (e: YT.OnErrorEvent) => {
            if (loadingWatchdogRef.current) {
              window.clearTimeout(loadingWatchdogRef.current);
              loadingWatchdogRef.current = null;
            }
            const failedTrack = activeCustomTrackRef.current;
            const failedId = failedTrack?.videoId;
            console.warn('[VybZ] YT Player error:', e?.data, failedId);

            if (failedId) {
              failedTrackIdsRef.current.add(failedId);
            }

            // Universal Auto-Healing: Find clean, embeddable replacement for ANY route/song
            if (failedTrack && failedTrack.title && failedTrack.title.trim()) {
              const q = `${failedTrack.title} ${failedTrack.artist || ''} official audio`;
              fetch(`/api/search?q=${encodeURIComponent(q)}`)
                .then((r) => (r.ok ? r.json() : null))
                .then((data) => {
                  const results: Array<{ id: string; title: string; thumbnail?: string }> = data?.results || [];
                  // Find the first alternate video whose ID is not already failed and not the current failed ID
                  const alternate = results.find(
                    (r) => r.id && r.id !== failedId && !failedTrackIdsRef.current.has(r.id)
                  );

                  if (alternate && playerRef.current) {
                    failedTrack.videoId = alternate.id;
                    if (alternate.thumbnail) failedTrack.thumbnail = alternate.thumbnail;

                    // Update current queue in-memory so subsequent user navigation uses the working ID
                    queueRef.current = queueRef.current.map((item) =>
                      item.id === failedId
                        ? { ...item, id: alternate.id, thumbnail: alternate.thumbnail || item.thumbnail }
                        : item
                    );
                    setPlaybackQueue([...queueRef.current], queueIndexRef.current);

                    // Always start replacement at 0s (never carry over ghost previous position!)
                    lastPositionRef.current = 0;
                    setCurrentTime(0);

                    try {
                      playerRef.current.loadVideoById({
                        videoId: alternate.id,
                        startSeconds: 0,
                      });
                      setTimeout(() => {
                        try {
                          playerRef.current?.playVideo();
                        } catch {}
                      }, 100);
                    } catch {}

                    persistState();
                    return;
                  }
                  playNextTrackRef.current();
                })
                .catch(() => {
                  playNextTrackRef.current();
                });
            } else {
              playNextTrackRef.current();
            }
          },
        },
      };

        new window.YT.Player(mountNode, playerOptions);
      });
    }, 150);

    return () => {
      isCancelled = true;
      window.clearTimeout(initTimer);
      if (loadingWatchdogRef.current) {
        window.clearTimeout(loadingWatchdogRef.current);
        loadingWatchdogRef.current = null;
      }
      stopProgressInterval();
      try {
        playerRef.current?.destroy();
      } catch {}
      playerRef.current = null;
      isReadyRef.current = false;
      if (container) {
        container.innerHTML = '';
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [containerRef]);

  // When current station / world changes
  const prevWorldIdRef = useRef(currentWorld.id);
  useEffect(() => {
    if (prevWorldIdRef.current !== currentWorld.id) {
      prevWorldIdRef.current = currentWorld.id;
      const activeTrackId =
        activeCustomTrackRef.current?.videoId || usePlayerStore.getState().currentTrackId;
      const isAlreadyPlayingThisWorld = Boolean(
        activeTrackId && currentWorld.tracks?.some((t) => t.id === activeTrackId)
      );
      if (isAlreadyPlayingThisWorld) {
        return;
      }
      const tracks = currentWorld.tracks ?? [];
      const worldQueue: QueueTrack[] = tracks.map((t) => ({
        id: t.id,
        title: t.title,
        artist: t.artist || currentWorld.name,
        thumbnail: `https://img.youtube.com/vi/${t.id}/mqdefault.jpg`,
      }));
      queueRef.current = worldQueue;
      queueIndexRef.current = 0;
      if (worldQueue.length > 0) {
        activeCustomTrackRef.current = {
          videoId: worldQueue[0].id,
          title: worldQueue[0].title,
          artist: worldQueue[0].artist,
          thumbnail: worldQueue[0].thumbnail,
        };
      }
      setPlaybackQueue(worldQueue, 0);
      const p = playerRef.current;
      if (!p || !isReadyRef.current) return;

      const trackIds = currentWorld.tracks?.map((t) => t.id) ?? [];
      if (trackIds.length === 0) return;

      try {
        if (isPlaying) {
          setIsLoading(true);
          p.loadPlaylist(trackIds, 0, 0);
        } else {
          p.cuePlaylist(trackIds, 0, 0);
        }
        setTimeout(updateTrackMeta, 500);
      } catch {}
    }
  }, [currentWorld, isPlaying, setIsLoading, updateTrackMeta, setPlaybackQueue]);

  // Sync volume & mute
  useEffect(() => {
    const p = playerRef.current;
    if (!p) return;
    try {
      if (isMuted) {
        p.mute();
      } else {
        p.unMute();
      }
      p.setVolume(volume);
    } catch {}
  }, [volume, isMuted]);

  // Sync shuffle
  useEffect(() => {
    const p = playerRef.current;
    if (!p) return;
    try {
      p.setShuffle(isShuffle);
    } catch {}
  }, [isShuffle]);

  // User Play Action (Direct user click handler -> browser autoplay policy satisfied!)
  const play = useCallback(() => {
    userIntentPlayingRef.current = true;
    wasPlayingBeforeHideRef.current = true;
    ensureSilentAudio();
    setIsLoading(true);
    scheduleLoadingWatchdog();
    const p = playerRef.current;
    if (!p) return;

    try {
      p.playVideo();
    } catch {
      if (activeCustomTrackRef.current?.videoId) {
        try {
          p.loadVideoById({
            videoId: activeCustomTrackRef.current.videoId,
            startSeconds: lastPositionRef.current > 0 ? lastPositionRef.current : 0,
          });
          p.playVideo();
        } catch {}
      } else {
        const trackIds = currentWorldRef.current.tracks?.map((t) => t.id) ?? [];
        try {
          p.loadPlaylist(trackIds, 0, lastPositionRef.current > 0 ? lastPositionRef.current : 0);
        } catch {}
      }
    }
  }, [setIsLoading]);

  const pause = useCallback(() => {
    userIntentPlayingRef.current = false;
    wasPlayingBeforeHideRef.current = false;
    pauseSilentAudio();
    const p = playerRef.current;
    if (!p) return;
    try {
      p.pauseVideo();
      setIsPlaying(false);
      persistState();
    } catch {}
  }, [setIsPlaying, persistState]);

  const seekTo = useCallback(
    (sec: number) => {
      lastPositionRef.current = sec;
      autoAdvancedTrackRef.current = '';
      const p = playerRef.current;
      if (!p) return;
      try {
        setCurrentTime(sec);
        p.seekTo(sec, true);
        persistState();
      } catch {}
    },
    [setCurrentTime, persistState]
  );

  const playCustomVideoId = useCallback(
    (
      videoId: string,
      title?: string,
      artist?: string,
      thumbnail?: string,
      contextQueue?: QueueTrack[],
      queueStartIndex?: number,
      isVibeRadioMode?: boolean,
      initialDuration?: string | number
    ) => {
      const p = playerRef.current;
      userIntentPlayingRef.current = true;
      wasPlayingBeforeHideRef.current = true;
      ensureSilentAudio();
      autoAdvancedTrackRef.current = '';

      const resolvedTitle = title || 'Playing Song';
      const resolvedArtist = artist || 'YouTube Music';
      const resolvedThumb = thumbnail || `https://img.youtube.com/vi/${videoId}/mqdefault.jpg`;
      // Increment songs played count for smart non-intrusive APK prompt
      try {
        const curCount = Number(localStorage.getItem('vybz_songs_played_count') || 0);
        localStorage.setItem('vybz_songs_played_count', String(curCount + 1));
        window.dispatchEvent(new Event('vybz-song-played'));
      } catch {}

      trackEvent('play_song', {
        song_id: videoId,
        song_title: resolvedTitle,
        artist: resolvedArtist,
        world_id: currentWorldRef.current?.id || '',
      });

      scheduleLoadingWatchdog();

      if (!p) {
        setIsLoading(true);
        setTrackInfo(
          queueStartIndex !== undefined ? Math.max(0, queueStartIndex) : 0,
          contextQueue?.length || 1,
          resolvedTitle,
          resolvedArtist,
          resolvedThumb,
          videoId
        );
        if (contextQueue && contextQueue.length > 0) {
          setPlaybackQueue([...contextQueue], Math.max(0, queueStartIndex ?? 0));
        }
        pendingTrackRef.current = {
          videoId,
          title,
          artist,
          thumbnail,
          contextQueue,
          queueStartIndex,
          isVibeRadioMode,
          initialDuration,
        };
        return;
      }
      try {
        setIsLoading(true);
        setCurrentTime(0);
        lastPositionRef.current = 0;

        const liveTop25 = usePlayerStore.getState().top25Tracks;
        // Immediately set the exact duration if known
        const knownDur =
          initialDuration ||
          contextQueue?.find((q) => q.id === videoId)?.duration ||
          liveTop25.find((t) => t.id === videoId)?.duration;
        const initSec = parseDurationToSeconds(knownDur);
        if (initSec > 0) {
          setDuration(initSec);
        }

        activeCustomTrackRef.current = {
          videoId,
          title: resolvedTitle,
          artist: resolvedArtist,
          thumbnail: resolvedThumb,
          duration: initSec > 0 ? initSec : undefined,
        };

        if (isVibeRadioMode !== undefined) {
          isVibeRadioModeRef.current = isVibeRadioMode;
        } else if (contextQueue && contextQueue.length > 0) {
          isVibeRadioModeRef.current = false;
        } else {
          isVibeRadioModeRef.current = true;
        }

        // Populate context queue initially
        let isNewRadioSeed = false;

        if (contextQueue && contextQueue.length > 0) {
          queueRef.current = contextQueue;
          queueIndexRef.current =
            queueStartIndex !== undefined
              ? queueStartIndex
              : contextQueue.findIndex((q) => q.id === videoId);
        } else if (
          queueRef.current.length === 0 ||
          !queueRef.current.some((q) => q.id === videoId)
        ) {
          // If song is from Top 25
          const topIdx = liveTop25.findIndex((t) => t.id === videoId);
          if (topIdx !== -1) {
            queueRef.current = liveTop25.map((t) => ({
              id: t.id,
              title: `${t.title} (${t.movie})`,
              artist: t.singers,
              thumbnail: t.thumbnail,
              duration: t.duration,
            }));
            queueIndexRef.current = topIdx;
            isVibeRadioModeRef.current = false;
          } else {
            // Instant local vibe matches (0ms delay)
            const localVibe = getLocalVibeTracks(videoId, resolvedTitle, resolvedArtist);
            queueRef.current = [
              {
                id: videoId,
                title: resolvedTitle,
                artist: resolvedArtist,
                thumbnail: resolvedThumb,
                duration: initSec > 0 ? initSec : undefined,
              },
              ...localVibe,
            ];
            queueIndexRef.current = 0;
            isVibeRadioModeRef.current = true;
            isNewRadioSeed = true;
          }
        } else {
          // Song already in existing queue: keep queue rock solid and update index
          const idx = queueRef.current.findIndex((q) => q.id === videoId);
          if (idx !== -1) queueIndexRef.current = idx;
        }

        p.loadVideoById({
          videoId,
          startSeconds: 0,
        });

        try {
          p.playVideo();
        } catch {}

        setTrackInfo(
          queueIndexRef.current >= 0 ? queueIndexRef.current : 0,
          queueRef.current.length || 1,
          resolvedTitle,
          resolvedArtist,
          resolvedThumb,
          videoId
        );
        setPlaybackQueue([...queueRef.current], Math.max(0, queueIndexRef.current));
        usePlayerStore.getState().setIsVibeRadioMode(isVibeRadioModeRef.current);
        syncMediaSession(
          resolvedTitle,
          resolvedArtist,
          resolvedThumb,
          initSec > 0 ? initSec : undefined,
          0
        );
        window.setTimeout(persistState, 0);

        // In Vibe Radio mode: fetch pure music recommendations only if starting new seed OR queue running low (<= 2 tracks left)
        const queueRemaining = queueRef.current.length - queueIndexRef.current;
        if (isVibeRadioModeRef.current && (isNewRadioSeed || queueRemaining <= 2)) {
          usePlayerStore.getState().setIsLoadingQueue(true);
          fetchRelatedVibeQueue(videoId, resolvedTitle, resolvedArtist)
            .then((related) => {
              if (related && related.length > 0) {
                const existingIds = new Set(queueRef.current.map((q) => q.id));
                const freshTracks = related.filter(
                  (r) =>
                    !existingIds.has(r.id) &&
                    !isDuplicateSong(r.title, resolvedTitle) &&
                    !queueRef.current.some((q) => isDuplicateSong(q.title, r.title))
                );
                if (freshTracks.length > 0) {
                  // If queue currently only contains the seed track, initialize queue cleanly; otherwise append
                  if (queueRef.current.length <= 1) {
                    queueRef.current = [queueRef.current[0], ...freshTracks].slice(0, 60);
                  } else {
                    queueRef.current = [...queueRef.current, ...freshTracks].slice(0, 60);
                  }
                  setTrackInfo(
                    queueIndexRef.current,
                    queueRef.current.length,
                    resolvedTitle,
                    resolvedArtist,
                    resolvedThumb,
                    videoId
                  );
                  setPlaybackQueue([...queueRef.current], queueIndexRef.current);
                  persistState();
                }
              }
            })
            .finally(() => {
              usePlayerStore.getState().setIsLoadingQueue(false);
            });
        }
      } catch {}
    },
    [setCurrentTime, setDuration, setIsLoading, setTrackInfo, setPlaybackQueue, syncMediaSession, persistState]
  );

  // Play track at specific index in current vibe world
  const playAt = useCallback(
    (index: number) => {
      try {
        const tracks = currentWorldRef.current.tracks ?? [];
        const worldQueue: QueueTrack[] = tracks.map((t) => ({
          id: t.id,
          title: t.title,
          artist: t.artist || currentWorldRef.current.name,
          thumbnail: `https://img.youtube.com/vi/${t.id}/mqdefault.jpg`,
        }));
        const safeIdx = Math.max(0, Math.min(index, worldQueue.length - 1));
        const targetTrack = worldQueue[safeIdx];
        if (targetTrack) {
          playCustomVideoId(
            targetTrack.id,
            targetTrack.title,
            targetTrack.artist,
            targetTrack.thumbnail,
            worldQueue,
            safeIdx,
            false
          );
        }
      } catch {}
    },
    [playCustomVideoId]
  );

  // Play next track (Automatic autoplay or Next button)
  const playNextTrack = useCallback(() => {
    userIntentPlayingRef.current = true;
    wasPlayingBeforeHideRef.current = true;
    const currentRepeat = repeatModeRef.current;
    const p = playerRef.current;
    if (!p) return;

    // 1. Repeat One
    if (currentRepeat === 'one') {
      autoAdvancedTrackRef.current = '';
      p.seekTo(0, true);
      p.playVideo();
      return;
    }

    const queue = queueRef.current;
    let nextIdx = queueIndexRef.current + 1;

    // If queue is empty or no custom track, populate queue from current vibe world
    if (!activeCustomTrackRef.current || queue.length === 0) {
      const worldTracks = currentWorldRef.current?.tracks || [];
      if (worldTracks.length > 0) {
        const worldQueue: QueueTrack[] = worldTracks.map((t) => ({
          id: t.id,
          title: t.title,
          artist: t.artist || currentWorldRef.current.name,
          thumbnail: `https://img.youtube.com/vi/${t.id}/mqdefault.jpg`,
        }));
        queueRef.current = worldQueue;
        const curIdx = Math.max(0, usePlayerStore.getState().trackIndex);
        const nextWorldIdx = (curIdx + 1) % worldQueue.length;
        const nextTrack = worldQueue[nextWorldIdx];
        queueIndexRef.current = nextWorldIdx;
        playCustomVideoId(
          nextTrack.id,
          nextTrack.title,
          nextTrack.artist,
          nextTrack.thumbnail,
          worldQueue,
          nextWorldIdx,
          false
        );
        return;
      }
      p.nextVideo();
      updateTrackMeta();
      return;
    }

    // 2. Shuffle Mode
    if (isShuffleRef.current && queue.length > 1) {
      let randIdx = Math.floor(Math.random() * queue.length);
      if (randIdx === queueIndexRef.current) {
        randIdx = (randIdx + 1) % queue.length;
      }
      nextIdx = randIdx;
    }

    // 3. Next track available in queue
    if (queue.length > 0 && nextIdx < queue.length) {
      const nextTrack = queue[nextIdx];
      queueIndexRef.current = nextIdx;

      // If in vibe radio mode and queue running low (< 4 tracks remaining), pre-fetch more tracks
      if (isVibeRadioModeRef.current && nextIdx >= queue.length - 4) {
        const seedTrack = queue[queue.length - 1] || nextTrack;
        fetchRelatedVibeQueue(seedTrack.id, seedTrack.title, seedTrack.artist).then(async (more) => {
          const existingIds = new Set(queueRef.current.map((q) => q.id));
          let fresh = (more || []).filter(
            (m) => !existingIds.has(m.id) && !queueRef.current.some((q) => isDuplicateSong(q.title, m.title))
          );
          if (fresh.length === 0) {
            const relaxed = await fetchRelatedVibeQueue(seedTrack.id, seedTrack.title, seedTrack.artist, {
              relaxCluster: true,
            });
            fresh = (relaxed || []).filter(
              (m) => !existingIds.has(m.id) && !queueRef.current.some((q) => isDuplicateSong(q.title, m.title))
            );
          }
          if (fresh.length > 0) {
            const MAX_QUEUE_WINDOW = 250;
            let merged = [...queueRef.current, ...fresh];
            if (merged.length > MAX_QUEUE_WINDOW && queueIndexRef.current > 30) {
              const trimCount = Math.min(merged.length - MAX_QUEUE_WINDOW, queueIndexRef.current - 20);
              if (trimCount > 0) {
                merged = merged.slice(trimCount);
                queueIndexRef.current = Math.max(0, queueIndexRef.current - trimCount);
              }
            }
            queueRef.current = merged;
            setPlaybackQueue([...queueRef.current], queueIndexRef.current);
          }
        });
      }

      playCustomVideoId(
        nextTrack.id,
        nextTrack.title,
        nextTrack.artist,
        nextTrack.thumbnail,
        queue,
        nextIdx,
        isVibeRadioModeRef.current,
        nextTrack.duration
      );
      return;
    }

    // 4. End of queue reached: in Infinite Vibe Radio mode (unless Repeat All is active),
    // fetch fresh tracks from the last song before ever wrapping around to index 0.
    if (queue.length > 0 && isVibeRadioModeRef.current && currentRepeat !== 'all') {
      const seedTrack = queue[queue.length - 1];
      if (seedTrack?.id && !loadMoreLockRef.current) {
        loadMoreLockRef.current = true;
        usePlayerStore.getState().setIsLoadingQueue(true);
        (async () => {
          try {
            let candidates = await fetchRelatedVibeQueue(seedTrack.id, seedTrack.title, seedTrack.artist);
            const existingIds = new Set(queueRef.current.map((q) => q.id));
            let fresh = (candidates || []).filter(
              (r) => !existingIds.has(r.id) && !queueRef.current.some((q) => isDuplicateSong(q.title, r.title))
            );
            if (fresh.length === 0) {
              candidates = await fetchRelatedVibeQueue(seedTrack.id, seedTrack.title, seedTrack.artist, {
                relaxCluster: true,
              });
              fresh = (candidates || []).filter(
                (r) => !existingIds.has(r.id) && !queueRef.current.some((q) => isDuplicateSong(q.title, r.title))
              );
            }
            if (fresh.length > 0) {
              const prevLen = queueRef.current.length;
              const merged = [...queueRef.current, ...fresh];
              const targetTrack = merged[prevLen];
              let nextQueueIdx = prevLen;
              const MAX_QUEUE_WINDOW = 250;
              let finalQueue = merged;
              if (finalQueue.length > MAX_QUEUE_WINDOW && nextQueueIdx > 30) {
                const trimCount = Math.min(finalQueue.length - MAX_QUEUE_WINDOW, nextQueueIdx - 20);
                if (trimCount > 0) {
                  finalQueue = finalQueue.slice(trimCount);
                  nextQueueIdx = Math.max(0, nextQueueIdx - trimCount);
                }
              }
              queueRef.current = finalQueue;
              queueIndexRef.current = nextQueueIdx;
              setPlaybackQueue([...finalQueue], nextQueueIdx);
              playCustomVideoId(
                targetTrack.id,
                targetTrack.title,
                targetTrack.artist,
                targetTrack.thumbnail,
                finalQueue,
                nextQueueIdx,
                true,
                targetTrack.duration
              );
              return;
            }
          } catch {
            // Fall through to wrap-around if offline/unavailable
          } finally {
            usePlayerStore.getState().setIsLoadingQueue(false);
            loadMoreLockRef.current = false;
          }

          // Offline / zero-fresh fallback: wrap around so playback never dies silently
          const fallbackIdx = 0;
          const fallbackTrack = queueRef.current[fallbackIdx];
          if (fallbackTrack) {
            queueIndexRef.current = fallbackIdx;
            playCustomVideoId(
              fallbackTrack.id,
              fallbackTrack.title,
              fallbackTrack.artist,
              fallbackTrack.thumbnail,
              queueRef.current,
              fallbackIdx,
              isVibeRadioModeRef.current,
              fallbackTrack.duration
            );
          }
        })();
        return;
      }
    }

    // 5. Wrap around queue (Finite playlists / Repeat All / Offline fallback)
    if (queue.length > 0) {
      const wrappedIdx = nextIdx % queue.length;
      const nextTrack = queue[wrappedIdx];
      queueIndexRef.current = wrappedIdx;
      playCustomVideoId(
        nextTrack.id,
        nextTrack.title,
        nextTrack.artist,
        nextTrack.thumbnail,
        queue,
        wrappedIdx,
        isVibeRadioModeRef.current,
        nextTrack.duration
      );
      return;
    }

    // 5. Autoplay recommendation fallback
    const curId = activeCustomTrackRef.current?.videoId;
    const curTitle = activeCustomTrackRef.current?.title || '';
    const curArtist = activeCustomTrackRef.current?.artist || '';
    const fallbackVibe = getLocalVibeTracks(curId || '', curTitle, curArtist);
    if (fallbackVibe.length > 0) {
      const nextSong = fallbackVibe[0];
      playCustomVideoId(
        nextSong.id,
        nextSong.title,
        nextSong.artist,
        nextSong.thumbnail,
        fallbackVibe,
        0,
        true,
        nextSong.duration
      );
      return;
    }

    // Default fallback to Top 25
    const liveTop25 = usePlayerStore.getState().top25Tracks;
    const top25Idx = liveTop25.findIndex((t) => t.id === curId);
    const nextTop25Idx = (top25Idx + 1) % liveTop25.length;
    const nextSong = liveTop25[nextTop25Idx];

    const top25Queue: QueueTrack[] = liveTop25.map((t) => ({
      id: t.id,
      title: `${t.title} (${t.movie})`,
      artist: t.singers,
      thumbnail: t.thumbnail,
      duration: t.duration,
    }));

    playCustomVideoId(
      nextSong.id,
      `${nextSong.title} (${nextSong.movie})`,
      nextSong.singers,
      nextSong.thumbnail,
      top25Queue,
      nextTop25Idx,
      false,
      nextSong.duration
    );
  }, [playCustomVideoId, updateTrackMeta, setPlaybackQueue]);

  // Play previous track
  const playPrevTrack = useCallback(() => {
    userIntentPlayingRef.current = true;
    wasPlayingBeforeHideRef.current = true;
    const p = playerRef.current;
    if (!p) return;

    const now = Date.now();
    const timeSinceLastPrev = now - lastPrevTapTimeRef.current;
    lastPrevTapTimeRef.current = now;

    // If user clicked Prev within 2.5s, force skip to previous track even if curTime > 2s
    let shouldSeekOnly = false;
    try {
      const curTime = p.getCurrentTime?.() ?? 0;
      if (curTime > 2 && timeSinceLastPrev > 2500) {
        shouldSeekOnly = true;
      }
    } catch {}

    if (shouldSeekOnly) {
      p.seekTo(0, true);
      return;
    }

    const queue = queueRef.current;

    // If queue is empty or no custom track, populate queue from current vibe world
    if (!activeCustomTrackRef.current || queue.length === 0) {
      const worldTracks = currentWorldRef.current?.tracks || [];
      if (worldTracks.length > 0) {
        const worldQueue: QueueTrack[] = worldTracks.map((t) => ({
          id: t.id,
          title: t.title,
          artist: t.artist || currentWorldRef.current.name,
          thumbnail: `https://img.youtube.com/vi/${t.id}/mqdefault.jpg`,
        }));
        queueRef.current = worldQueue;
        const curIdx = Math.max(0, usePlayerStore.getState().trackIndex);
        let prevWorldIdx = curIdx - 1;
        if (prevWorldIdx < 0) prevWorldIdx = worldQueue.length - 1;
        const prevTrack = worldQueue[prevWorldIdx];
        queueIndexRef.current = prevWorldIdx;
        playCustomVideoId(
          prevTrack.id,
          prevTrack.title,
          prevTrack.artist,
          prevTrack.thumbnail,
          worldQueue,
          prevWorldIdx,
          false
        );
        return;
      }
      p.previousVideo();
      updateTrackMeta();
      return;
    }

    let prevIdx = queueIndexRef.current - 1;
    // Loop to end of queue if at beginning
    if (prevIdx < 0 && queue.length > 1) {
      prevIdx = queue.length - 1;
    }

    if (queue.length > 0 && prevIdx >= 0 && prevIdx < queue.length) {
      const prevTrack = queue[prevIdx];
      queueIndexRef.current = prevIdx;
      playCustomVideoId(
        prevTrack.id,
        prevTrack.title,
        prevTrack.artist,
        prevTrack.thumbnail,
        queue,
        prevIdx,
        isVibeRadioModeRef.current,
        prevTrack.duration
      );
      return;
    }

    // If at the beginning of queue, restart track
    p.seekTo(0, true);
  }, [playCustomVideoId, updateTrackMeta]);

  // Keep ref updated for event handlers
  playNextTrackRef.current = playNextTrack;
  playPrevTrackRef.current = playPrevTrack;

  const playSearchQuery = useCallback(
    (query: string, title?: string, artist?: string, thumbnail?: string) => {
      userIntentPlayingRef.current = true;
      wasPlayingBeforeHideRef.current = true;
      lastPositionRef.current = 0;
      const p = playerRef.current;
      if (!p) return;
      try {
        setIsLoading(true);
        activeCustomTrackRef.current = {
          videoId: '',
          title: title || query,
          artist: artist || 'YouTube Search',
          thumbnail: thumbnail || '',
        };
        // YouTube Iframe API native search playlist
        p.loadPlaylist({
          list: query,
          listType: 'search',
          index: 0,
          startSeconds: 0,
        });
        setTrackInfo(
          0,
          1,
          title || query,
          artist || 'Search Match',
          thumbnail || `https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600&q=80`
        );
        persistState();
      } catch {}
    },
    [setIsLoading, setTrackInfo, persistState]
  );

  const playFromQueueIndex = useCallback(
    (index: number) => {
      const q = queueRef.current;
      if (q.length > 0 && q[index]) {
        const target = q[index];
        playCustomVideoId(
          target.id,
          target.title,
          target.artist,
          target.thumbnail,
          q,
          index,
          isVibeRadioModeRef.current,
          target.duration
        );
        return;
      }
      playAt(index);
    },
    [playCustomVideoId, playAt]
  );

  const loadMoreLockRef = useRef(false);

  const loadMoreQueueTracks = useCallback(async () => {
    if (!isVibeRadioModeRef.current) return;
    if (loadMoreLockRef.current) return;
    if (queueRef.current.length === 0) return;

    const lastTrack = queueRef.current[queueRef.current.length - 1];
    if (!lastTrack?.id) return;

    loadMoreLockRef.current = true;
    usePlayerStore.getState().setIsLoadingQueue(true);

    try {
      let more = await fetchRelatedVibeQueue(lastTrack.id, lastTrack.title, lastTrack.artist);
      const existingIds = new Set(queueRef.current.map((q) => q.id));
      let fresh = (more || []).filter(
        (r) =>
          !existingIds.has(r.id) &&
          !queueRef.current.some((q) => isDuplicateSong(q.title, r.title))
      );

      if (fresh.length === 0) {
        more = await fetchRelatedVibeQueue(lastTrack.id, lastTrack.title, lastTrack.artist, {
          relaxCluster: true,
        });
        fresh = (more || []).filter(
          (r) =>
            !existingIds.has(r.id) &&
            !queueRef.current.some((q) => isDuplicateSong(q.title, r.title))
        );
      }

      if (fresh.length > 0) {
        const MAX_QUEUE_WINDOW = 250;
        let merged = [...queueRef.current, ...fresh];
        if (merged.length > MAX_QUEUE_WINDOW && queueIndexRef.current > 30) {
          const trimCount = Math.min(merged.length - MAX_QUEUE_WINDOW, queueIndexRef.current - 20);
          if (trimCount > 0) {
            merged = merged.slice(trimCount);
            queueIndexRef.current = Math.max(0, queueIndexRef.current - trimCount);
          }
        }
        queueRef.current = merged;
        setPlaybackQueue([...merged], queueIndexRef.current);
        persistState();
      }
    } catch {
      // Ignore network errors on scroll load
    } finally {
      usePlayerStore.getState().setIsLoadingQueue(false);
      setTimeout(() => {
        loadMoreLockRef.current = false;
      }, 1000);
    }
  }, [setPlaybackQueue, persistState]);

  return {
    play,
    pause,
    next: playNextTrack,
    prev: playPrevTrack,
    seekTo,
    playAt,
    playFromQueueIndex,
    playCustomVideoId,
    playSearchQuery,
    loadMoreQueueTracks,
  };
}
