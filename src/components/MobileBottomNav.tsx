import { LayoutGrid, Flame, Radio, Mic2, FolderHeart, Heart } from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';
import { usePlayerStore, type PlayerCategory } from '../store/playerStore';
import { navigateTo } from '../utils/navigation';

interface MobileBottomNavProps {
  onCategorySelect?: () => void;
}

const pathMap: Record<PlayerCategory, string> = {
  all: '/',
  trending: '/top-25',
  vibes: '/vibes',
  artists: '/artists',
  playlists: '/playlists',
  favorites: '/liked',
};

/**
 * Native-feeling thumb-zone bottom navigation bar for mobile viewports (< 768px).
 * Sits cleanly below the docked mini-player in flex flow so it never covers content.
 */
export default function MobileBottomNav({ onCategorySelect }: MobileBottomNavProps) {
  const { activeCategory, setActiveCategory, likedSongs } = usePlayerStore(
    useShallow((s) => ({
      activeCategory: s.activeCategory,
      setActiveCategory: s.setActiveCategory,
      likedSongs: s.likedSongs,
    }))
  );

  const items: Array<{
    id: PlayerCategory;
    label: string;
    icon: React.ReactNode;
  }> = [
    { id: 'all', label: 'Home', icon: <LayoutGrid size={19} /> },
    { id: 'trending', label: 'Top 25', icon: <Flame size={19} /> },
    { id: 'vibes', label: 'Vibes', icon: <Radio size={19} /> },
    { id: 'artists', label: 'Artists', icon: <Mic2 size={19} /> },
    { id: 'playlists', label: 'Playlists', icon: <FolderHeart size={19} /> },
    {
      id: 'favorites',
      label: 'Liked',
      icon: (
        <span className="relative inline-flex">
          <Heart
            size={19}
            className={
              activeCategory === 'favorites'
                ? 'fill-rose-400 text-rose-400'
                : likedSongs.length > 0
                  ? 'text-rose-400'
                  : ''
            }
          />
          {likedSongs.length > 0 && (
            <span className="absolute -right-2.5 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold leading-none text-white">
              {likedSongs.length > 99 ? '99+' : likedSongs.length}
            </span>
          )}
        </span>
      ),
    },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden shrink-0 z-40 border-t border-white/10 bg-[#080c13] pb-[max(0.55rem,env(safe-area-inset-bottom))] pt-1 select-none"
    >
      <div className="flex items-stretch justify-around px-0.5 sm:px-1">
        {items.map((item) => {
          const isActive = activeCategory === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                navigateTo(pathMap[item.id] || '/');
                setActiveCategory(item.id);
                if (typeof window !== 'undefined') {
                  window.dispatchEvent(new CustomEvent('vybz-category-select', { detail: item.id }));
                  window.dispatchEvent(new CustomEvent('vybz-scroll-top'));
                }
                onCategorySelect?.();
              }}
              aria-current={isActive ? 'page' : undefined}
              className={`flex flex-1 min-w-0 flex-col items-center justify-center gap-0.5 py-1.5 min-h-[48px] transition-colors active:scale-95 ${
                isActive ? 'text-amber-400' : 'text-white/55 hover:text-white/90'
              }`}
            >
              {item.icon}
              <span className="truncate max-w-full px-0.5 text-[11px] font-medium tracking-tight">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

