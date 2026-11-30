import { useEffect, useRef } from 'react';
import { usePlayerStore } from '../store/playerStore';
import { cleanSongTitle } from '../utils/mediaHelpers';

interface TodayPlaylistBoardProps {
  onPlayAt: (index: number) => void;
}

export default function TodayPlaylistBoard({ onPlayAt }: TodayPlaylistBoardProps) {
  const { currentWorld, trackIndex, isPlaying, currentTrackId, trackTitle } = usePlayerStore();
  const activeItemRef = useRef<HTMLLIElement | null>(null);

  const allTracks = currentWorld.tracks || [];

  useEffect(() => {
    activeItemRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [currentTrackId, currentWorld.id]);

  return (
    <aside
      aria-label="Today's Playlist Chalkboard"
      className="hidden lg:block absolute right-6 xl:right-10 top-1/2 -translate-y-1/2 z-20 w-64 xl:w-72 select-none"
    >
      {/* Hanging rope shadow & pin */}
      <div className="mx-auto h-3 w-1 rounded-t bg-stone-700/60 shadow" />

      {/* Wooden Framed Blackboard */}
      <div className="relative rounded-xl border-[6px] border-[#3e271c] bg-[#141816]/95 p-4 shadow-[0_20px_50px_rgba(0,0,0,0.85)] backdrop-blur-md">
        {/* Subtle chalkboard texture grain */}
        <div className="absolute inset-0 rounded-lg bg-[radial-gradient(#ffffff08_1px,transparent_1px)] [background-size:8px_8px] pointer-events-none" />

        {/* Chalkboard Header */}
        <div className="relative flex items-baseline justify-between gap-2">
          <h2 className="font-chalk text-[1.75rem] font-bold tracking-wide text-white/95 drop-shadow-[0_2px_4px_rgba(255,255,255,0.2)]">
            Today's Playlist
          </h2>
          <span className="font-mono text-[0.62rem] text-amber-300/80 shrink-0">
            {allTracks.length} Songs
          </span>
        </div>

        {/* Chalk Divider */}
        <div className="my-2 h-px w-full bg-gradient-to-r from-transparent via-white/30 to-transparent" />

        {/* Scrollable 25-Songs List */}
        <ul className="relative mt-2 max-h-[min(235px,36dvh)] xl:max-h-[min(265px,42dvh)] overflow-y-auto pr-1 space-y-1 font-sans">
          {allTracks.map((track, i) => {
            const isActive = currentTrackId
              ? track.id === currentTrackId ||
                (Boolean(trackTitle) &&
                  cleanSongTitle(trackTitle) === cleanSongTitle(track.title))
              : i === trackIndex;
            // Short clean title without artist
            const cleanTitle = track.title.split('-')[0].trim();

            return (
              <li
                key={`${currentWorld.id}-${i}`}
                ref={isActive ? activeItemRef : undefined}
              >
                <button
                  type="button"
                  onClick={() => onPlayAt(i)}
                  className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left transition-all ${
                    isActive
                      ? 'bg-amber-400/20 text-amber-200 font-semibold border border-amber-400/35 shadow-inner'
                      : 'text-white/80 hover:bg-white/10 hover:text-white border border-transparent'
                  }`}
                >
                  <span className="font-mono text-xs text-white/50 w-5 shrink-0 tabular-nums">
                    {i + 1}.
                  </span>
                  <span translate="no" className="notranslate truncate text-xs xl:text-sm tracking-wide">
                    {cleanTitle}
                  </span>
                  {isActive && (
                    <span className="ml-auto text-xs text-amber-300 shrink-0 animate-pulse">
                      {isPlaying ? '▶' : '⏸'}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>

        {/* Bottom Chalk Footer */}
        <div className="mt-3 flex items-center justify-center gap-2 text-[0.62rem] text-white/40 font-mono tracking-widest pt-2 border-t border-white/10">
          <span>SCROLL FOR ALL {allTracks.length} TRACKS</span>
        </div>
      </div>
    </aside>
  );
}

