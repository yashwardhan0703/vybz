import type React from 'react';

/** Offline-safe inline SVG music artwork fallback that never triggers network retries. */
export const SAFE_ARTWORK_FALLBACK =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 120'%3E%3Crect width='120' height='120' rx='16' fill='%23111827'/%3E%3Ccircle cx='60' cy='60' r='36' fill='%23f59e0b' opacity='0.14'/%3E%3Cpath d='M74 34v36.5a11.5 11.5 0 1 1-7-10.6V45l-20 5.5v25a11.5 11.5 0 1 1-7-10.6V43l34-9Z' fill='%23fbbf24'/%3E%3C/svg%3E";

/** Safe image error handler: retries hqdefault once for YouTube thumbs, then uses clean SVG artwork. */
export function handleArtworkError(e: React.SyntheticEvent<HTMLImageElement>) {
  const el = e.currentTarget;
  if (el.src.includes('mqdefault.jpg') && !el.dataset.hqTried) {
    el.dataset.hqTried = '1';
    el.src = el.src.replace('mqdefault.jpg', 'hqdefault.jpg');
    return;
  }
  el.onerror = null;
  el.src = SAFE_ARTWORK_FALLBACK;
}

/** Formats seconds into m:ss or h:mm:ss display string. */
export function formatTime(sec: number): string {
  if (!isFinite(sec) || sec <= 0) return '0:00';
  const total = Math.floor(sec);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = (total % 60).toString().padStart(2, '0');
  if (h > 0) {
    return `${h}:${m.toString().padStart(2, '0')}:${s}`;
  }
  return `${m}:${s}`;
}

/** Strips noisy YouTube suffixes like [Official Video] or label tails and separates Movie/Track. */
export const APP_VERSION = '3.5.2';

export interface TrackDisplayInfo {
  displayTitle: string;
  displaySubtitle: string;
}

const PURE_NOISE_SEGMENT_RE =
  /^(official(\s+(music|lyrical|lyric|audio|video))?|lyrical(\s+(video|song))?|lyrics?|full\s+(song|video|audio)|audio(\s+song)?|video(\s+song)?|hd|4k|8k|uhd|1080p|t-?series|zee\s*music(\s*company)?|sony\s*music(\s*india)?|tips(\s*official)?|yrf|speed\s*records|saregama|white\s*hill(\s*music)?|ishtar\s*music|venus|eros\s*now|shemaroo|पूरा\s*(वीडियो|ऑडियो)\s*(गाना)?|लिरिकल\s*वीडियो|फुल\s*(वीडियो|सॉन्ग)|लिरिक्स)$/i;

const KNOWN_ARTIST_PREFIXES = [
  'b praak', 'jagjit singh', 'jasleen royal', 'kumar sanu', 'arijit singh',
  'atif aslam', 'sidhu moose wala', 'yo yo honey singh', 'honey singh',
  'diljit dosanjh', 'badshah', 'shreya ghoshal', 'udit narayan', 'alka yagnik',
  'lata mangeshkar', 'mohammed rafi', 'kishore kumar', 'lucky ali', 'mohit chauhan',
  'kk', 'rahat fateh ali khan', 'nusrat fateh ali khan', 'jubin nautiyal',
  'sonu nigam', 'armaan malik', 'darshan raval', 'anuv jain', 'prateek kuhad',
  'ap dhillon', 'karan aujla', 'shubh', 'pankaj udhas', 'shankar mahadevan',
  'hariharan', 'vishal mishra', 'sachin-jigar', 'pritam', 'a.r. rahman', 'ar rahman',
];

function stripTrailingTitleNoise(s: string): string {
  return s
    .replace(/\s*[-|']?\s*(पूरा\s*(वीडियो|ऑडियो)\s*(गाना)?|लिरिकल\s*वीडियो|फुल\s*(वीडियो|सॉन्ग)|ऑफिशियल\s*(वीडियो|ऑडियो)|लिरिक्स)\s*$/gi, '')
    .replace(/\s*[-|]?\s*(official\s+(music\s+|lyrical\s+|lyric\s+)?(video|audio)|lyrical\s+(video|song)|full\s+(video\s+)?song|title\s+song|video\s+song|lyrics?|hd|4k|8k)\s*$/gi, '')
    .replace(/\s+song\s*$/i, '')
    .replace(/['"`]+$/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function toSmartTitleCase(s: string): string {
  if (!s) return s;
  const letters = s.replace(/[^a-zA-Z]/g, '');
  if (letters.length >= 4 && letters === letters.toUpperCase()) {
    return s
      .toLowerCase()
      .replace(/\b([a-z])/g, (_, ch: string) => ch.toUpperCase());
  }
  return s;
}

function matchesArtistName(segment: string, rawArtist?: string): boolean {
  const segLow = segment.toLowerCase().trim();
  if (!segLow) return false;
  if (KNOWN_ARTIST_PREFIXES.some((a) => segLow === a || segLow.startsWith(`${a} &`) || segLow.startsWith(`${a},`))) {
    return true;
  }
  if (!rawArtist) return false;
  const artTokens = rawArtist
    .toLowerCase()
    .split(/[,&|]+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 3);
  return artTokens.some((tok) => segLow === tok || segLow.includes(tok));
}

export function parseTrackMetadata(rawTitle: string, rawArtist?: string): TrackDisplayInfo {
  if (!rawTitle) return { displayTitle: 'VybZ Hit', displaySubtitle: rawArtist || 'VybZ Music' };

  const cleanArtist =
    rawArtist && !/t-series|zee music|sony music|speed records|saregama|tips|ishtar/i.test(rawArtist)
      ? rawArtist.trim()
      : '';

  // 1. Strip bracketed technical/YouTube noise: [Official Video], (Full Video), (Audio), (4K), etc.
  const cleaned = rawTitle
    .replace(/[([][^\])]*?(official|video|audio|lyrics|lyrical|full song|teaser|trailer|4k|hd|remix|slowed|reverb|full video|from\s+["']?[^"'\])]+["']?)[^\])]*?[\])]/gi, '')
    .replace(/:\s*(akshay|salman|shah\s*rukh|ranbir|kartik|deepika|alia|katrina|shraddha|kiara|hrithik|varun)[^|]*/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();

  // 2. Split on pipe(s) and discard pure-noise / label segments
  const pipeParts = cleaned
    .split(/\|+/)
    .map((p) => p.trim())
    .filter((p) => p && !PURE_NOISE_SEGMENT_RE.test(p));

  let primary = pipeParts[0] || cleaned;
  const secondary = pipeParts[1] || '';

  // 3. Handle "Left - Right" inside primary carefully (never promote LYRICS / Movie / Actor to title)
  if (primary.includes(' - ')) {
    const dashParts = primary.split(' - ').map((p) => p.trim()).filter(Boolean);
    if (dashParts.length >= 2) {
      const left = stripTrailingTitleNoise(dashParts[0]);
      const right = stripTrailingTitleNoise(dashParts[1]);
      if (!right || PURE_NOISE_SEGMENT_RE.test(right)) {
        primary = left;
      } else if (matchesArtistName(left, cleanArtist) && !matchesArtistName(right, cleanArtist)) {
        primary = right;
      } else {
        primary = left;
      }
    }
  }

  // 4. Clean trailing noise words ("Title Song", "Song", "Lyrical Video") & trailing artist tags
  let songTitle = stripTrailingTitleNoise(primary);
  if (cleanArtist) {
    const artistTokens = cleanArtist
      .split(/[,&]+/)
      .map((t) => t.trim())
      .filter((t) => t.length >= 3);
    for (const tok of artistTokens) {
      const escaped = tok.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const stripped = songTitle
        .replace(new RegExp(`\\s+(?:by\\s+|feat\\.?\\s+)?${escaped}(?:\\s*&\\s*[a-z\\s]+)?$`, 'i'), '')
        .trim();
      if (stripped.length >= 3) {
        songTitle = stripped;
      }
    }
  }
  songTitle = toSmartTitleCase(songTitle) || 'VybZ Hit';

  const subtitle =
    cleanArtist ||
    (secondary && !PURE_NOISE_SEGMENT_RE.test(secondary) ? secondary : '') ||
    'VybZ Music';

  return {
    displayTitle: songTitle,
    displaySubtitle: subtitle,
  };
}

export function cleanSongTitle(raw: string): string {
  if (!raw) return '';
  return parseTrackMetadata(raw).displayTitle;
}

/** Encode a custom playlist or favorites list into a compact shareable URL string */
export function encodeSharedPlaylist(
  name: string,
  tracks: Array<{ id: string; title: string; artist: string; thumbnail?: string }>
): string {
  const compact = {
    n: (name || 'My Playlist').slice(0, 40),
    t: tracks.slice(0, 30).map((tr) => [
      tr.id,
      cleanSongTitle(tr.title).slice(0, 45),
      (tr.artist || '').slice(0, 30),
    ]),
  };
  const json = JSON.stringify(compact);
  return encodeURIComponent(btoa(unescape(encodeURIComponent(json))));
}

/** Decode shared playlist data from URL parameter */
export function decodeSharedPlaylist(
  encoded: string
): { name: string; tracks: Array<{ id: string; title: string; artist: string; thumbnail: string }> } | null {
  try {
    const json = decodeURIComponent(escape(atob(decodeURIComponent(encoded))));
    const parsed = JSON.parse(json);
    if (!parsed || !Array.isArray(parsed.t)) return null;
    const name = typeof parsed.n === 'string' ? parsed.n : 'Shared Playlist';
    const tracks = parsed.t
      .filter((item: any) => Array.isArray(item) && item[0])
      .map((item: any) => ({
        id: String(item[0]),
        title: String(item[1] || 'Music Track'),
        artist: String(item[2] || 'VybZ Artist'),
        thumbnail: `https://img.youtube.com/vi/${item[0]}/mqdefault.jpg`,
      }));
    if (tracks.length === 0) return null;
    return { name, tracks };
  } catch {
    return null;
  }
}

export interface DedicatedVibePayload {
  trackId?: string;
  title: string;
  artist: string;
  worldId?: string;
  note: string;
  from?: string;
}

/** Encode a song/vibe dedication with a personal note into a clean URL-safe parameter */
export function encodeDedicatedVibe(payload: DedicatedVibePayload): string {
  const compact = {
    i: (payload.trackId || '').slice(0, 20),
    t: cleanSongTitle(payload.title || 'VybZ Vibe').slice(0, 60),
    a: (payload.artist || 'VybZ Music').slice(0, 40),
    w: (payload.worldId || '').slice(0, 30),
    n: (payload.note || 'Yeh vibe tere liye ✨').slice(0, 110),
    f: (payload.from || '').slice(0, 25),
  };
  const json = JSON.stringify(compact);
  const b64 = btoa(unescape(encodeURIComponent(json)));
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** Decode a dedicated vibe payload from ?d=... or ?dedicate=... */
export function decodeDedicatedVibe(encoded: string): DedicatedVibePayload | null {
  try {
    let b64 = decodeURIComponent(encoded).replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4) b64 += '=';
    const json = decodeURIComponent(escape(atob(b64)));
    const parsed = JSON.parse(json);
    if (!parsed || typeof parsed.t !== 'string' || typeof parsed.n !== 'string') return null;
    return {
      trackId: typeof parsed.i === 'string' && parsed.i ? parsed.i : undefined,
      title: parsed.t,
      artist: typeof parsed.a === 'string' ? parsed.a : 'VybZ Music',
      worldId: typeof parsed.w === 'string' && parsed.w ? parsed.w : undefined,
      note: parsed.n,
      from: typeof parsed.f === 'string' && parsed.f ? parsed.f : undefined,
    };
  } catch {
    return null;
  }
}

/** Shares a track or app link with WhatsApp fallback and clipboard copy */
export async function shareTrackOrApp(
  title?: string,
  artist?: string,
  customUrl?: string
): Promise<'shared' | 'copied'> {
  const songTitle = title ? cleanSongTitle(title) : 'Top Indian Hits';
  const songArtist = artist || 'VybZ';
  const shareTitle = `${songTitle} – ${songArtist} on VybZ`;

  let shareUrl = 'https://vybzmusic.online';
  if (customUrl) {
    shareUrl = customUrl.startsWith('http')
      ? customUrl
      : `https://vybzmusic.online${customUrl.startsWith('/') ? '' : '/'}${customUrl}`;
  } else if (typeof window !== 'undefined' && window.location.pathname && window.location.pathname !== '/') {
    shareUrl = `https://vybzmusic.online${window.location.pathname}`;
  }

  const shareText = title
    ? `Listen to "${songTitle}" by ${songArtist} ad-free on VybZ Music:`
    : 'Listen to India’s Top 25 hits and ambient nostalgic vibes ad-free on VybZ Music:';

  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({
        title: shareTitle,
        text: shareText,
        url: shareUrl,
      });
      return 'shared';
    } catch {
      // User cancelled or share dismissed
    }
  }

  if (typeof navigator !== 'undefined' && navigator.clipboard) {
    try {
      await navigator.clipboard.writeText(`${shareText} ${shareUrl}`);
      return 'copied';
    } catch {}
  }

  if (typeof window !== 'undefined') {
    const waUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(`${shareText} ${shareUrl}`)}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  }
  return 'copied';
}

