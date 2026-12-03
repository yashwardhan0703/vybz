import { Play, Heart, X, Sparkles, Send } from 'lucide-react';
import { WORLDS } from '../data/worlds';
import type { DedicatedVibePayload } from '../utils/mediaHelpers';

interface DedicatedVibeModalProps {
  data: DedicatedVibePayload | null;
  onClose: () => void;
  onPlayDedicated: (data: DedicatedVibePayload) => void;
  onSendBack: (data: DedicatedVibePayload) => void;
}

export default function DedicatedVibeModal({
  data,
  onClose,
  onPlayDedicated,
  onSendBack,
}: DedicatedVibeModalProps) {
  if (!data) return null;

  const matchedWorld =
    (data.worldId ? WORLDS.find((w) => w.id === data.worldId) : undefined) || WORLDS[0];
  const bgImage = matchedWorld?.bg || '/vibes/chai-tapri.webp';
  const artwork = data.trackId
    ? `https://img.youtube.com/vi/${data.trackId}/mqdefault.jpg`
    : bgImage;

  return (
    <div
      className="fixed inset-0 z-[10002] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fade-in"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md overflow-hidden rounded-3xl border border-amber-400/40 bg-[#0c111c] shadow-[0_25px_70px_rgba(0,0,0,0.95)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Background Aesthetic Photo */}
        <img
          src={bgImage}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 size-full object-cover opacity-35"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090d16] via-[#090d16]/80 to-black/40" />

        <button
          type="button"
          onClick={onClose}
          aria-label="Close dedicated vibe"
          className="absolute top-3.5 right-3.5 z-20 grid size-8 place-items-center rounded-full bg-black/50 text-white/75 hover:bg-black/80 hover:text-white transition-colors cursor-pointer"
        >
          <X size={16} />
        </button>

        <div className="relative z-10 p-6 sm:p-7 text-center space-y-5">
          {/* Sender Badge */}
          <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-400/15 px-3.5 py-1 text-xs font-bold text-amber-300 shadow">
            <Heart size={12} className="fill-rose-400 text-rose-400 animate-pulse" />
            <span>
              {data.from ? `${data.from} dedicated a vibe to you` : 'Someone dedicated a vibe to you'}
            </span>
          </div>

          {/* Personal Note Card */}
          <div className="rounded-2xl border border-white/15 bg-black/45 p-4 sm:p-5 backdrop-blur-sm shadow-inner">
            <Sparkles size={16} className="mx-auto mb-2 text-amber-400" />
            <p className="text-base sm:text-lg font-semibold italic text-white leading-relaxed">
              &ldquo;{data.note}&rdquo;
            </p>
          </div>

          {/* Dedicated Track / Station Preview */}
          <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.06] p-3 text-left">
            <img
              src={artwork}
              alt={data.title}
              className="size-13 shrink-0 rounded-xl object-cover border border-white/15 bg-black/60"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-white">{data.title}</p>
              <p className="truncate text-xs text-amber-300/85 font-medium">{data.artist}</p>
              {matchedWorld && (
                <p className="truncate text-[10px] text-white/55 mt-0.5">
                  Station: {matchedWorld.nameHindi} ({matchedWorld.name})
                </p>
              )}
            </div>
          </div>

          {/* CTAs */}
          <div className="flex flex-col gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => onPlayDedicated(data)}
              className="w-full flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 via-orange-400 to-amber-500 py-3.5 px-5 text-sm font-black text-black shadow-[0_12px_30px_rgba(245,158,11,0.4)] hover:brightness-110 active:scale-[0.98] transition-all cursor-pointer"
            >
              <Play size={17} fill="black" />
              <span>Play Dedicated Vibe</span>
            </button>

            <button
              type="button"
              onClick={() => onSendBack(data)}
              className="w-full flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 py-2.5 px-4 text-xs font-semibold text-white/85 hover:bg-white/10 hover:text-amber-300 active:scale-[0.98] transition-all cursor-pointer"
            >
              <Send size={13} />
              <span>Send One Back to a Friend</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
