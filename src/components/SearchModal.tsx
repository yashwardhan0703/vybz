import { useState, useEffect, useRef, useCallback } from 'react';
import { Search, X, Play, Music, Loader2, PlayCircle, Clock, Trash2, ArrowLeft, Flame, Disc3, Coffee, MoonStar, Heart } from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';
import { usePlayerStore } from '../store/playerStore';
import { THEMES } from '../data/worlds';
import { ARTISTS_CATALOG } from '../data/artistsData';
import { BEST_OF_90S_TRACKS, BHAKTI_BHAJAN_TRACKS, isMovieOrNonMusic } from '../utils/vibeRecommender';
import type { QueueTrack } from '../hooks/useYouTube';
import { handleArtworkError, parseTrackMetadata } from '../utils/mediaHelpers';

function normalizeFuzzy(str: string): string {
  return (str || '')
    .toLowerCase()
    .replace(/aa/g, 'a')
    .replace(/ee/g, 'i')
    .replace(/oo/g, 'u')
    .replace(/th/g, 't')
    .replace(/bh/g, 'b')
    .replace(/kh/g, 'k')
    .replace(/ph/g, 'f')
    .replace(/[^a-z0-9\u0900-\u097f\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function fuzzyScoreMatch(query: string, title: string, artist: string, album = ''): number {
  const qNorm = normalizeFuzzy(query);
  if (!qNorm) return 0;
  const tNorm = normalizeFuzzy(title);
  const aNorm = normalizeFuzzy(artist);
  const alNorm = normalizeFuzzy(album);
  const combined = `${tNorm} ${aNorm} ${alNorm}`;

  if (tNorm === qNorm) return 100;
  if (tNorm.startsWith(qNorm)) return 92;
  if (tNorm.includes(qNorm)) return 85;
  if (combined.replace(/\s+/g, '').includes(qNorm.replace(/\s+/g, ''))) return 80;

  const qTokens = qNorm.split(' ').filter((t) => t.length >= 2);
  if (qTokens.length === 0) return 0;
  const matched = qTokens.filter((tok) => combined.includes(tok)).length;
  if (matched === qTokens.length) return 75;
  if (qTokens.length >= 2 && matched >= Math.ceil(qTokens.length * 0.7)) return 55;
  return 0;
}

export interface SearchResultItem {
  id: string;
  title: string;
  artist: string;
  duration?: string;
  thumbnail: string;
  source: 'youtube' | 'station';
  mediaType?: 'song' | 'video';
  isTopResult?: boolean;
}

interface SearchModalProps {
  onPlayCustomVideoId: (
    videoId: string,
    title?: string,
    artist?: string,
    thumbnail?: string,
    contextQueue?: Array<{ id: string; title: string; artist: string; thumbnail: string; duration?: string | number }>,
    queueStartIndex?: number,
    isVibeRadioMode?: boolean,
    initialDuration?: string | number
  ) => void;
  onPlaySearchQuery?: (query: string, title?: string, artist?: string, thumbnail?: string) => void;
}

const QUICK_TAGS = [
  'Arijit Singh',
  'Diljit Dosanjh',
  '90s Bollywood',
  'Kishore Kumar',
  'Atif Aslam',
  'Lo-Fi Hindi',
  'Sufi Hits',
  'Punjabi Beats',
];

const QUICK_MOOD_CARDS = [
  { label: 'Top 25 Hits', sub: 'Daily Trending', query: 'Bollywood Trending 2025', icon: 'flame' as const },
  { label: 'Best Of 90s', sub: 'Kumar Sanu & Udit', query: '90s Bollywood Romantic Hits', icon: 'disc' as const },
  { label: 'Chai Tapri', sub: 'Acoustic & Retro', query: 'Kishore Kumar Chai Tapri', icon: 'coffee' as const },
  { label: 'Sufi & Sukoon', sub: 'Late Night Soul', query: 'Sufi Songs Nusrat Rahat', icon: 'moon' as const },
];

const SEARCH_HISTORY_KEY = 'vybz_search_history_v1';
const MAX_SEARCH_HISTORY = 10;

function loadSearchHistory(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(SEARCH_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === 'string' && item.trim().length > 0).slice(0, MAX_SEARCH_HISTORY);
  } catch {
    return [];
  }
}

function persistSearchHistory(items: string[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(SEARCH_HISTORY_KEY, JSON.stringify(items.slice(0, MAX_SEARCH_HISTORY)));
  } catch {}
}

function extractYouTubeId(urlOrText: string): string | null {
  const trimmed = urlOrText.trim();
  const match = trimmed.match(
    /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/
  );
  if (match) return match[1];
  if (/^[\w-]{11}$/.test(trimmed) && !trimmed.includes(' ')) return trimmed;
  return null;
}

export default function SearchModal({ onPlayCustomVideoId }: SearchModalProps) {
  const { isSearchOpen, setSearchOpen, likedSongs, toggleLike } = usePlayerStore(
    useShallow((s) => ({
      isSearchOpen: s.isSearchOpen,
      setSearchOpen: s.setSearchOpen,
      likedSongs: s.likedSongs,
      toggleLike: s.toggleLike,
    }))
  );
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResultItem[]>([]);
  const [searchFilter, setSearchFilter] = useState<'all' | 'song' | 'video'>('all');
  const [isLoading, setIsLoading] = useState(false);
  const [apiOffline, setApiOffline] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const [searchHistory, setSearchHistory] = useState<string[]>(loadSearchHistory);

  const inputRef = useRef<HTMLInputElement>(null);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const longPressTriggeredRef = useRef(false);

  const addToSearchHistory = useCallback((term: string) => {
    const clean = term.trim();
    if (clean.length < 2) return;
    setSearchHistory((prev) => {
      const next = [clean, ...prev.filter((item) => item.toLowerCase() !== clean.toLowerCase())].slice(
        0,
        MAX_SEARCH_HISTORY
      );
      persistSearchHistory(next);
      return next;
    });
  }, []);

  const removeHistoryItem = useCallback((term: string) => {
    setSearchHistory((prev) => {
      const next = prev.filter((item) => item !== term);
      persistSearchHistory(next);
      return next;
    });
  }, []);

  const clearAllHistory = useCallback(() => {
    setSearchHistory([]);
    persistSearchHistory([]);
  }, []);

  // Auto focus input when opened & handle mobile / browser back button
  useEffect(() => {
    if (isSearchOpen) {
      const timer = setTimeout(() => {
        inputRef.current?.focus();
        setSelectedIndex(0);
      }, 50);

      // Push /search to history so pressing back closes search page
      if (window.location.pathname !== '/search') {
        window.history.pushState({ modal: 'search' }, '', '/search');
      }

      const handlePopState = () => {
        setSearchOpen(false);
      };

      window.addEventListener('popstate', handlePopState);
      return () => {
        clearTimeout(timer);
        window.removeEventListener('popstate', handlePopState);
      };
    }
  }, [isSearchOpen, setSearchOpen]);

  const closeSearch = useCallback(() => {
    if (window.location.pathname === '/search') {
      if (window.history.length > 1) {
        window.history.back();
      } else {
        window.history.replaceState(null, '', '/');
        setSearchOpen(false);
      }
    } else {
      setSearchOpen(false);
    }
  }, [setSearchOpen]);

  // Execute YouTube Live Search with instant 0ms local matches + AbortController
  const executeSearch = useCallback(async (searchQuery: string) => {
    const q = searchQuery.trim();
    if (!q) {
      if (abortControllerRef.current) abortControllerRef.current.abort();
      setResults([]);
      setIsLoading(false);
      return;
    }

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsLoading(true);
    setApiOffline(false);

    // 1. Direct YouTube link or ID check
    const directYtId = extractYouTubeId(q);
    if (directYtId) {
      setResults([
        {
          id: directYtId,
          title: `Direct YouTube Video (${directYtId})`,
          artist: 'YouTube',
          thumbnail: `https://img.youtube.com/vi/${directYtId}/mqdefault.jpg`,
          source: 'youtube',
        },
      ]);
      setIsLoading(false);
      return;
    }

    // 2. Instant 0ms Fuzzy Local Matches Across All 1,000+ Catalog Songs
    const scoredLocal: Array<{ item: SearchResultItem; score: number }> = [];
    const seenIds = new Set<string>();

    const considerLocal = (item: SearchResultItem, album = '') => {
      if (!item.id || seenIds.has(item.id)) return;
      const sc = fuzzyScoreMatch(q, item.title, item.artist, album);
      if (sc <= 0) return;
      seenIds.add(item.id);
      scoredLocal.push({ item, score: sc });
    };

    usePlayerStore.getState().top25Tracks.forEach((track) => {
      considerLocal(
        {
          id: track.id,
          title: track.title,
          artist: `${track.singers} • ${track.movie}`,
          duration: track.duration,
          thumbnail: track.thumbnail,
          source: 'station',
        },
        track.movie
      );
    });

    usePlayerStore.getState().dailyTop25Tracks.forEach((track) => {
      considerLocal(
        {
          id: track.id,
          title: track.title,
          artist: `${track.singers} • Today's Top Hits`,
          duration: track.duration,
          thumbnail: track.thumbnail,
          source: 'station',
        },
        track.movie
      );
    });

    ARTISTS_CATALOG.forEach((artist) => {
      artist.topTracks?.forEach((t) => {
        considerLocal(
          {
            id: t.id,
            title: t.title,
            artist: `${artist.name}${t.album ? ` • ${t.album}` : ''}`,
            duration: t.duration !== undefined ? String(t.duration) : undefined,
            thumbnail: `https://img.youtube.com/vi/${t.id}/mqdefault.jpg`,
            source: 'station',
          },
          t.album || ''
        );
      });
    });

    THEMES.forEach((theme) => {
      theme.tracks.forEach((t) => {
        considerLocal({
          id: t.id,
          title: t.title,
          artist: `${t.artist} • ${theme.nameHindi}`,
          thumbnail: `https://img.youtube.com/vi/${t.id}/mqdefault.jpg`,
          source: 'station',
        });
      });
    });

    [...BEST_OF_90S_TRACKS, ...BHAKTI_BHAJAN_TRACKS].forEach((t) => {
      considerLocal({
        id: t.id,
        title: t.title,
        artist: t.artist,
        duration: t.duration !== undefined ? String(t.duration) : undefined,
        thumbnail: t.thumbnail,
        source: 'station',
      });
    });

    scoredLocal.sort((a, b) => b.score - a.score);
    const localMatches = scoredLocal.slice(0, 20).map((s) => s.item);

    setResults(localMatches);
    setSelectedIndex(-1);

    // 3. Fetch live YouTube Search results in parallel (debounced)
    const youtubeResults: SearchResultItem[] = [];
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`, {
        signal: controller.signal,
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.results) && data.results.length > 0) {
          for (const item of data.results) {
            if (isMovieOrNonMusic(item.title, item.duration)) continue;
            if (localMatches.some((lm) => lm.id === item.id)) continue;
            const parsed = parseTrackMetadata(item.title, item.artist);
            youtubeResults.push({
              id: item.id,
              title: parsed.displayTitle,
              artist: parsed.displaySubtitle,
              duration: item.duration,
              thumbnail: item.thumbnail || `https://img.youtube.com/vi/${item.id}/mqdefault.jpg`,
              source: 'youtube',
              mediaType: item.mediaType === 'video' ? 'video' : 'song',
              isTopResult: Boolean(item.isTopResult),
            });
          }
        }
      } else {
        setApiOffline(true);
      }
    } catch (err: any) {
      if (err?.name === 'AbortError') return;
      setApiOffline(true);
    }

    if (controller.signal.aborted) return;

    setResults([...localMatches, ...youtubeResults]);
    setSelectedIndex(-1);
    setSearchFilter('all');
    setIsLoading(false);
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setQuery(val);

    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);

    if (!val.trim()) {
      setResults([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    debounceTimerRef.current = setTimeout(() => {
      executeSearch(val);
    }, 350);
  };

  const handleSelectTrack = useCallback(
    (item: SearchResultItem, _index?: number) => {
      if (!item.id) return;
      addToSearchHistory(query.trim() || item.title);
      // Spotify/JioSaavn style: seed queue with ONLY the chosen track so RD Radio Mix populates clean Up Next songs
      const radioQueue: QueueTrack[] = [
        {
          id: item.id,
          title: item.title,
          artist: item.artist,
          thumbnail: item.thumbnail,
          duration: item.duration,
        },
      ];

      onPlayCustomVideoId(
        item.id,
        item.title,
        item.artist,
        item.thumbnail,
        radioQueue,
        0,
        true, // isVibeRadioMode
        item.duration // exact known duration
      );
      closeSearch();
    },
    [onPlayCustomVideoId, closeSearch, addToSearchHistory, query]
  );

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      closeSearch();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => Math.min(results.length - 1, prev + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => Math.max(-1, prev - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (selectedIndex >= 0 && selectedIndex < results.length) {
        handleSelectTrack(results[selectedIndex], selectedIndex);
      } else if (query.trim()) {
        if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
        setIsLoading(true);
        addToSearchHistory(query.trim());
        executeSearch(query.trim());
      }
    }
  };

  if (!isSearchOpen) return null;

  return (
    <>
      {/* Backdrop (Zero heavy blur for 60 FPS mobile WebView typing) */}
      <div
        className="fixed inset-0 z-50 bg-black/80 transition-opacity"
        onClick={closeSearch}
        aria-hidden="true"
      />

      {/* Dedicated Full-Screen Search Page (Mobile/APK + Desktop) */}
      <div
        role="dialog"
        aria-label="VybZ Music & Lyrics Search"
        className="fixed inset-0 z-50 w-full flex flex-col h-[100dvh] overflow-hidden bg-[#070b12]"
      >
        <div className="flex flex-col flex-1 min-h-0 w-full max-w-4xl mx-auto">
        {/* Top Search Input Header */}
        <div className="flex w-full min-w-0 items-center gap-2.5 border-b border-white/10 px-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 sm:px-6 sm:py-4 shrink-0">
          <button
            type="button"
            onClick={closeSearch}
            aria-label="Back"
            className="grid size-9 sm:size-10 shrink-0 place-items-center rounded-full border border-white/10 bg-white/5 text-white/80 hover:bg-white/10 hover:text-white active:scale-95 transition-all cursor-pointer"
          >
            <ArrowLeft size={19} />
          </button>

          <div className="flex flex-1 min-w-0 items-center gap-2 rounded-full border border-white/10 bg-[#101624] px-3 py-2 sm:px-3.5 focus-within:border-amber-400/55 focus-within:bg-[#131b2c] transition-colors">
            <Search size={16} className="shrink-0 text-amber-400" />
            <input
              ref={inputRef}
              type="text"
              size={1}
              inputMode="search"
              enterKeyHint="search"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              value={query}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
              placeholder="Search songs, artists, 90s..."
              className="w-full flex-1 min-w-0 bg-transparent font-sans text-[16px] sm:text-sm text-white placeholder-white/40 outline-none focus:outline-none focus-visible:outline-none"
            />
            {isLoading && (
              <Loader2 size={15} className="shrink-0 animate-spin text-amber-400" />
            )}
            {query && !isLoading && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setResults([]);
                  inputRef.current?.focus();
                }}
                className="grid size-8 sm:size-9 shrink-0 place-items-center rounded-full bg-white/10 text-white/75 hover:bg-white/20 hover:text-white transition-colors"
                aria-label="Clear query"
              >
                <X size={15} />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={closeSearch}
            aria-label="Close search"
            className="hidden sm:inline-flex rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-[11px] font-mono text-white/65 hover:bg-white/10 hover:text-white shrink-0 active:scale-95 transition-all cursor-pointer"
          >
            ESC
          </button>
        </div>

        {/* Recent Search History + Trending + Quick Moods (shown when query is empty) */}
        {!query && (
          <div className="flex-1 min-h-0 min-w-0 p-3.5 sm:p-5 overflow-y-auto overflow-x-hidden space-y-5">
            {searchHistory.length > 0 && (
              <div>
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-white/55">
                    <Clock size={13} className="text-amber-400" />
                    <span>Recent Searches ({searchHistory.length})</span>
                  </div>
                  <button
                    type="button"
                    onClick={clearAllHistory}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-white/50 hover:bg-white/10 hover:text-rose-400 active:scale-95 transition-colors cursor-pointer"
                  >
                    <Trash2 size={11} />
                    <span>Clear history</span>
                  </button>
                </div>

                {/* Max 5 rows visible (~196px), remaining up to 10 revealed on scroll */}
                <ul className="max-h-[196px] overflow-y-auto pr-1 divide-y divide-white/5 rounded-2xl border border-white/10 bg-[#0d1320]">
                  {searchHistory.map((term) => (
                    <li
                      key={term}
                      onTouchStart={() => {
                        longPressTriggeredRef.current = false;
                        if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current);
                        longPressTimerRef.current = setTimeout(() => {
                          longPressTriggeredRef.current = true;
                          removeHistoryItem(term);
                        }, 500);
                      }}
                      onTouchMove={() => {
                        if (longPressTimerRef.current) {
                          clearTimeout(longPressTimerRef.current);
                          longPressTimerRef.current = null;
                        }
                      }}
                      onTouchEnd={() => {
                        if (longPressTimerRef.current) {
                          clearTimeout(longPressTimerRef.current);
                          longPressTimerRef.current = null;
                        }
                      }}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        removeHistoryItem(term);
                      }}
                      className="group flex items-center justify-between gap-2 px-3.5 py-2.5 hover:bg-white/[0.06] transition-colors select-none"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          if (longPressTriggeredRef.current) {
                            longPressTriggeredRef.current = false;
                            return;
                          }
                          setQuery(term);
                          addToSearchHistory(term);
                          executeSearch(term);
                        }}
                        className="flex flex-1 min-w-0 items-center gap-2.5 text-left cursor-pointer"
                      >
                        <Clock size={14} className="shrink-0 text-white/35 group-hover:text-amber-300 transition-colors" />
                        <span className="truncate text-xs sm:text-sm text-white/85 group-hover:text-white">
                          {term}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeHistoryItem(term);
                        }}
                        aria-label={`Remove ${term} from search history`}
                        title="Delete (or hold item)"
                        className="grid size-8 sm:size-9 shrink-0 place-items-center rounded-lg text-white/40 hover:bg-white/10 hover:text-rose-400 active:scale-95 transition-colors cursor-pointer"
                      >
                        <X size={15} />
                      </button>
                    </li>
                  ))}
                </ul>
                <p className="mt-1.5 text-[10px] text-white/35">
                  Tip: Tap × or press &amp; hold any search to remove it.
                </p>
              </div>
            )}

            <div>
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-white/55 mb-2.5">
                <Flame size={13} className="text-amber-400" />
                <span>Trending Searches</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {QUICK_TAGS.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => {
                      setQuery(tag);
                      addToSearchHistory(tag);
                      executeSearch(tag);
                    }}
                    className="rounded-full border border-white/10 bg-[#101624] px-3.5 py-1.5 text-xs font-medium text-white/80 transition-all hover:border-amber-400/45 hover:bg-amber-400/10 hover:text-amber-300 active:scale-95 cursor-pointer"
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-white/55 mb-2.5">
                <Music size={13} className="text-amber-400" />
                <span>Quick Browse Moods</span>
              </div>
              <div className="grid grid-cols-1 xs:grid-cols-2 gap-2 sm:gap-2.5">
                {QUICK_MOOD_CARDS.map((card) => (
                  <button
                    key={card.label}
                    type="button"
                    onClick={() => {
                      setQuery(card.query);
                      addToSearchHistory(card.query);
                      executeSearch(card.query);
                    }}
                    className="group flex items-center gap-3 rounded-2xl border border-white/10 bg-[#0d1320] p-3 text-left hover:border-amber-400/40 hover:bg-[#131b2c] active:scale-[0.98] transition-all cursor-pointer"
                  >
                    <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-amber-400/15 text-amber-400 border border-amber-400/25">
                      {card.icon === 'flame' && <Flame size={16} />}
                      {card.icon === 'disc' && <Disc3 size={16} />}
                      {card.icon === 'coffee' && <Coffee size={16} />}
                      {card.icon === 'moon' && <MoonStar size={16} />}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs sm:text-sm font-bold text-white group-hover:text-amber-300 transition-colors">
                        {card.label}
                      </p>
                      <p className="truncate text-[11px] text-white/45">
                        {card.sub}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Search Results List (YouTube Music-style Top Result + Filter Pills + Songs/Videos) */}
        {query && (() => {
          const filteredResults =
            searchFilter === 'all'
              ? results
              : results.filter((r) => (r.mediaType || 'song') === searchFilter);
          const showTopCard =
            searchFilter === 'all' &&
            filteredResults.length > 0 &&
            (filteredResults[0].isTopResult || filteredResults[0].source === 'youtube');
          const topResult = showTopCard ? filteredResults[0] : null;
          const listResults = topResult ? filteredResults.slice(1) : filteredResults;
          const isTopLiked = topResult ? likedSongs.some((s) => s.id === topResult.id) : false;

          return (
            <div className="flex-1 min-h-0 min-w-0 overflow-y-auto overflow-x-hidden p-2 sm:p-4 space-y-3">
              {apiOffline && (
                <div className="rounded-xl border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-[0.7rem] text-amber-200/90">
                  Live search unreachable — showing cached library &amp; Top 25 matches.
                </div>
              )}

              {/* Filter Chips: All / Songs / Videos */}
              {results.length > 0 && (
                <div className="flex items-center gap-1.5 px-1">
                  {(
                    [
                      { id: 'all', label: 'All' },
                      { id: 'song', label: 'Songs' },
                      { id: 'video', label: 'Videos' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        setSearchFilter(tab.id);
                        setSelectedIndex(-1);
                      }}
                      className={`rounded-full px-3.5 py-1.5 text-xs sm:text-[13px] font-bold transition-all cursor-pointer ${
                        searchFilter === tab.id
                          ? 'bg-white text-black shadow-sm'
                          : 'border border-white/10 bg-white/5 text-white/70 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              )}

              {isLoading && results.length === 0 ? (
                <div className="space-y-1 p-1">
                  {Array.from({ length: 4 }).map((_, sIdx) => (
                    <div
                      key={`search-skel-${sIdx}`}
                      className="flex items-center justify-between gap-3 p-2 sm:p-3 rounded-xl"
                    >
                      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
                        <div className="size-10 sm:size-12 rounded-lg shimmer-skeleton shrink-0" />
                        <div className="space-y-1.5 flex-1 min-w-0">
                          <div className="h-3.5 w-40 sm:w-56 rounded shimmer-skeleton" />
                          <div className="h-2.5 w-24 sm:w-36 rounded shimmer-skeleton opacity-60" />
                        </div>
                      </div>
                      <div className="size-8 rounded-full shimmer-skeleton shrink-0" />
                    </div>
                  ))}
                </div>
              ) : (
                <>
                  {/* Top Result Hero Card (YouTube Music style) */}
                  {topResult && (
                    <div
                      onClick={() => handleSelectTrack(topResult, 0)}
                      className={`group relative overflow-hidden rounded-2xl border p-3 sm:p-4 cursor-pointer transition-all ${
                        selectedIndex === 0
                          ? 'border-amber-400/60 bg-gradient-to-r from-amber-500/20 via-[#141b2a] to-[#0f1624]'
                          : 'border-white/12 bg-gradient-to-r from-amber-500/[0.11] via-[#121928] to-[#0d1320] hover:border-amber-400/45'
                      }`}
                    >
                      <div className="mb-2 flex items-center justify-between">
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/15 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-amber-300 border border-amber-400/25">
                          Top Result
                        </span>
                        {topResult.duration && (
                          <span className="font-mono text-[11px] text-white/50 tabular-nums">
                            {topResult.duration}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                        <div className="relative size-14 sm:size-16 shrink-0 overflow-hidden rounded-xl bg-neutral-800 shadow-lg">
                          <img
                            src={topResult.thumbnail}
                            alt={topResult.title}
                            className="size-full object-cover"
                            onError={handleArtworkError}
                          />
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm sm:text-base font-extrabold text-white group-hover:text-amber-300 transition-colors">
                            {topResult.title}
                          </p>
                          <p className="mt-0.5 truncate text-xs text-white/65">
                            {topResult.mediaType === 'video' ? 'Video' : 'Song'} • {topResult.artist}
                          </p>

                          <div className="mt-2.5 flex items-center gap-2">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleSelectTrack(topResult, 0);
                              }}
                              className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1 text-xs font-bold text-black shadow hover:bg-amber-400 active:scale-95 transition-all cursor-pointer"
                            >
                              <Play size={12} fill="currentColor" />
                              <span>Play</span>
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleLike({
                                  id: topResult.id,
                                  title: topResult.title,
                                  artist: topResult.artist,
                                  thumbnail: topResult.thumbnail,
                                  duration: topResult.duration,
                                });
                              }}
                              className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold transition-all cursor-pointer ${
                                isTopLiked
                                  ? 'border-amber-400/50 bg-amber-400/15 text-amber-300'
                                  : 'border-white/15 bg-white/5 text-white/80 hover:bg-white/10 hover:text-white'
                              }`}
                            >
                              <Heart size={12} fill={isTopLiked ? 'currentColor' : 'none'} />
                              <span>{isTopLiked ? 'Saved' : 'Save'}</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Remaining Songs & Videos List */}
                  <div className="divide-y divide-white/5">
                    {listResults.map((item, idx) => {
                      const actualIdx = topResult ? idx + 1 : idx;
                      const isSelected = actualIdx === selectedIndex;
                      return (
                        <div
                          key={`${item.id}-${actualIdx}`}
                          onClick={() => handleSelectTrack(item, actualIdx)}
                          className={`group flex items-center justify-between gap-2.5 sm:gap-3 rounded-xl border p-2 sm:p-2.5 cursor-pointer transition-all ${
                            isSelected
                              ? 'border-amber-400/35 bg-amber-400/10 text-white'
                              : 'border-transparent hover:bg-white/[0.06] text-white/90'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
                            <div className="relative size-10 sm:size-12 shrink-0 overflow-hidden rounded-lg bg-neutral-800 shadow aspect-square">
                              <img
                                src={item.thumbnail}
                                alt=""
                                loading="lazy"
                                className="size-full object-cover"
                                onError={handleArtworkError}
                              />
                              <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                                <Play size={16} fill="white" className="text-white" />
                              </div>
                            </div>

                            <div className="min-w-0 flex-1">
                              <p className="truncate text-xs sm:text-sm font-semibold text-white group-hover:text-amber-300 transition-colors">
                                {item.title}
                              </p>
                              <p className="truncate text-xs text-white/60 mt-0.5 flex items-center gap-1.5">
                                <PlayCircle size={12} className="text-amber-400/80 shrink-0" />
                                <span className="truncate">
                                  {item.mediaType === 'video' ? 'Video • ' : ''}
                                  {item.artist}
                                </span>
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {item.duration && (
                              <span className="font-mono text-xs text-white/45 tabular-nums hidden xs:inline">
                                {item.duration}
                              </span>
                            )}
                            <button
                              type="button"
                              aria-label="Play song"
                              className="grid size-9 sm:size-10 place-items-center rounded-full bg-white/10 text-white group-hover:bg-amber-400 group-hover:text-black transition-colors"
                            >
                              <Play size={14} fill="currentColor" className="ml-0.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}

              {filteredResults.length === 0 && !isLoading && (
                <div className="py-10 text-center">
                  <Music size={32} className="mx-auto text-white/20 mb-2" />
                  <p className="text-sm text-white/60">
                    No matching songs found. Try different words or lyrics!
                  </p>
                </div>
              )}
            </div>
          );
        })()}

        {/* Clean Desktop Footer (hidden on mobile to maximize space above keyboard) */}
        <div className="hidden sm:flex items-center justify-between border-t border-white/10 px-5 py-2.5 text-[11px] text-white/40 shrink-0">
          <span>Press Enter to search • ↑ ↓ to pick a song</span>
          <span className="text-amber-400/80 font-medium">VybZ Ad-Free Search</span>
        </div>
        </div>
      </div>
    </>
  );
}
