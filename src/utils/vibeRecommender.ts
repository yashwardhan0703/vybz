import { TOP_25_TRENDING_INDIAN } from '../data/trendingSongs';
import { ARTISTS_CATALOG } from '../data/artistsData';
import type { QueueTrack } from '../hooks/useYouTube';

export interface VibeCluster {
  id: string;
  name: string;
  keywords: string[];
  peerArtistNames: string[];
}

export const VIBE_CLUSTERS: Record<string, VibeCluster> = {
  haryanvi: {
    id: 'haryanvi',
    name: 'Desi Haryanvi Hits',
    keywords: [
      'haryanvi', 'masoom sharma', 'dhanda nyoliwala', 'bintu pabra', 'shiva choudhary',
      'ajay hooda', 'raju punjabi', 'pranjal dahiya', 'sumit parta', 'amanraj',
      'gulzaar chhaniwala', 'amit saini rohtakiya', 'mor haryanvi', 'gem tunes haryanvi',
      'sarwang', 'sihag', 'nav haryanvi', 'folk station'
    ],
    peerArtistNames: []
  },
  bhojpuri: {
    id: 'bhojpuri',
    name: 'Bhojpuri Superhits',
    keywords: [
      'bhojpuri', 'pawan singh', 'khesari', 'khesari lal', 'shilpi raj', 'silpi raj',
      'akshara singh', 'pramod premi', 'arvind akela', 'kallu', 'wave music', 'bhojpuriya'
    ],
    peerArtistNames: []
  },
  bhakti_devotional: {
    id: 'bhakti_devotional',
    name: 'Bhakti & Devotional',
    keywords: [
      'bhajan', 'aarti', 'chalisa', 'mantra', 'stotram', 'stotra', 'ashtak',
      'vandana', 'kirtan', 'bhakti', 'katha', 'hanuman', 'shambhu', 'mahadev',
      'bholenath', 'bhandari', 'achyutam', 'keshavam', 'govind', 'murari',
      'radhe', 'shyam', 'ganesh', 'ganpati', 'gayatri', 'ram siya', 'ram aayenge',
      'mere ghar ram', 'hey ram', 'ram dhun', 'ram ratan', 'jagdish hare',
      'aigiri nandini', 'mata rani', 't-series bhakti', 'devotional', 'prarthana',
      'namo namo'
    ],
    peerArtistNames: []
  },
  golden_vintage: {
    id: 'golden_vintage',
    name: '50s-70s Golden Vintage Classics',
    keywords: [
      'lata', 'mangeshkar', 'mohammed rafi', 'rafi', 'kishore kumar', 'mukesh', 'asha bhosle',
      'hemant kumar', 'manna dey', 'talat', 'meena kumari', 'madan mohan', 'shankar jaikishan',
      's.d. burman', 'sd burman', 'dil ek mandir', 'lag ja gale', 'ajeeb dastan', 'ruk ja raat',
      'mera saaya', 'chaudhvin', 'kabhi kabhie', 'pal pal dil', 'old hindi', 'vintage',
      'classic', 'purane gane', '196', '195', '197', 'black & white'
    ],
    peerArtistNames: ['Lata Mangeshkar', 'Mohammed Rafi', 'Kishore Kumar']
  },
  indie_sukoon: {
    id: 'indie_sukoon',
    name: 'Acoustic Sukoon & Indie Chill',
    keywords: [
      'anuv jain', 'prateek kuhad', 'kasoor', 'baarishein', 'husn', 'alag aasmaan',
      'gul', 'jo tum mere ho', 'choo lo', 'the local train', 'zaeden', 'jasleen royal',
      'heeriye', 'kho gaye', 'lo-fi', 'lofi', 'acoustic', 'chill', 'sukoon', 'indie'
    ],
    peerArtistNames: ['Anuv Jain', 'Jasleen Royal', 'Amit Trivedi']
  },
  party_hiphop: {
    id: 'party_hiphop',
    name: 'Desi Hip-Hop & Club Party',
    keywords: [
      'honey singh', 'badshah', 'shubh', 'anirudh', 'diljit', 'karan aujla', 'raftaar',
      'bohemia', 'imran khan', 'divine', 'emiway', 'dino james', 'ikka', 'blue eyes',
      'brown rang', 'cheques', 'baller', 'jugnu', 'dj waley', 'hukum', 'party', 'beat',
      'one bottle down', 'desi kalakaar', 'tauba tauba', 'satisfya', 'dopamine'
    ],
    peerArtistNames: ['Yo Yo Honey Singh', 'Badshah', 'Shubh', 'Anirudh Ravichander']
  },
  punjabi_swag: {
    id: 'punjabi_swag',
    name: 'Punjabi Swag & Drill',
    keywords: [
      'sidhu moose wala', 'sidhu moosewala', 'ap dhillon', 'gurinder gill', 'shubh',
      'karan aujla', 'amrit maan', 'so high', 'brown munde', 'with you', 'excuses',
      'punjabi', 'drill', 'jatt', 'swag'
    ],
    peerArtistNames: ['Shubh', 'Badshah']
  },
  nostalgia_90s: {
    id: 'nostalgia_90s',
    name: '90s Melodic Romance',
    keywords: [
      'kumar sanu', 'alka yagnik', 'udit narayan', 'sonu nigam', 'abhijeet', 'anuradha',
      'nadeem shravan', 'jatin lalit', 'ddlj', 'mohra', 'dhadkan', 'pardesi', 'kuch kuch',
      'tip tip', 'chura ke', 'dheere dheere', 'sandese aate hai', 'kal ho naa ho', '90s'
    ],
    peerArtistNames: ['Kumar Sanu', 'Alka Yagnik', 'Udit Narayan', 'Sonu Nigam']
  },
  sufi_soul: {
    id: 'sufi_soul',
    name: 'Sufi & Spiritual Soul',
    keywords: [
      'ar rahman', 'a.r. rahman', 'rahman', 'nusrat', 'rahat fateh', 'kailash kher',
      'kun faya', 'tajdar', 'chaiyya', 'namo namo', 'iktara', 'sufi', 'maula',
      'qawwali', 'khwaja', 'piya re', 'o re piya', 'afreen', 'arziyan'
    ],
    peerArtistNames: ['A.R. Rahman', 'Rahat Fateh Ali Khan', 'Nusrat Fateh Ali Khan', 'Javed Ali']
  },
  ghazal_soul: {
    id: 'ghazal_soul',
    name: 'Ghazal & Mehfil',
    keywords: [
      'jagjit singh', 'pankaj udhas', 'ghulam ali', 'mehdi hassan', 'talat aziz',
      'ghazal', 'shayari', 'mehfil', 'chithi na koi', 'tum itna jo', 'hoshwalon ko',
      'jhuki jhuki', 'aahista', 'chandi jaisa rang', 'kagaz ki kashti'
    ],
    peerArtistNames: ['Jagjit Singh', 'Rahat Fateh Ali Khan', 'Nusrat Fateh Ali Khan']
  },
  sad_heartbreak: {
    id: 'sad_heartbreak',
    name: 'Heartbreak & Sad Soul',
    keywords: [
      'b praak', 'sad', 'dard', 'judai', 'bewafa', 'tanhai', 'heartbreak', 'broken',
      'mann bharya', 'filhall', 'agar tum saath ho', 'channa mereya', 'hamari adhuri',
      'bekhayali', 'tadap', 'rona', 'dil toot', 'missing', 'alone', '3 am', 'khairiyat',
      'phir bhi tumko', 'tujhe bhula diya', 'ae dil hai mushkil', 'humdard', 'laaree choote'
    ],
    peerArtistNames: ['B Praak', 'Arijit Singh', 'Atif Aslam', 'Darshan Raval', 'Jubin Nautiyal', 'Mithoon']
  },
  travel_safar: {
    id: 'travel_safar',
    name: 'Long Drive & Safar',
    keywords: [
      'safarnama', 'ilahi', 'phir se ud chala', 'khaabon ke parinday', 'musafir',
      'dil chahta hai', 'patakha guddi', 'zindagi ek safar', 'matargashti', 'yun hi chala',
      'hairat', 'road trip', 'long drive', 'night drive', 'highway', 'safar', 'suffer',
      'love you zindagi', 'kabira', 'karwaan', 'o gujariya'
    ],
    peerArtistNames: ['Mohit Chauhan', 'Lucky Ali', 'Amit Trivedi', 'Shankar-Ehsaan-Loy', 'Pritam']
  },
  english_pop: {
    id: 'english_pop',
    name: 'International Pop & Hits',
    keywords: [
      'taylor swift', 'ed sheeran', 'billie eilish', 'the weeknd', 'weeknd', 'drake',
      'eminem', 'coldplay', 'dua lipa', 'justin bieber', 'charlie puth'
    ],
    peerArtistNames: []
  },
  modern_romance: {
    id: 'modern_romance',
    name: 'Modern Melodic Romance',
    keywords: [
      'arijit', 'atif', 'kk', 'mohit chauhan', 'pritam', 'vishal mishra', 'sachet',
      'parampara', 'jubin', 'mithoon', 'armaan malik', 'kesariya', 'tum hi ho', 'raabta',
      'jeena', 'pehle bhi main', 'zara sa', 'dil sambhal', 'shayad', 'hawayein', 'dua',
      'tera chehra', 'love', 'pyaar', 'ishq', 'dil', 'tum se hi', 'raanjhanaa'
    ],
    peerArtistNames: ['Arijit Singh', 'Atif Aslam', 'KK', 'Mohit Chauhan', 'Pritam', 'Sachet-Parampara', 'Jubin Nautiyal', 'Armaan Malik', 'Shreya Ghoshal']
  }
};

// Priority order: check specific moods/regional/vintage/indie/ghazal/sad/travel before broad romance
const CLUSTER_PRIORITY: (keyof typeof VIBE_CLUSTERS)[] = [
  'haryanvi',
  'bhojpuri',
  'bhakti_devotional',
  'ghazal_soul',
  'sad_heartbreak',
  'travel_safar',
  'golden_vintage',
  'indie_sukoon',
  'punjabi_swag',
  'party_hiphop',
  'nostalgia_90s',
  'sufi_soul',
  'english_pop',
  'modern_romance'
];

export function detectVibeCluster(title: string, artist: string): VibeCluster | null {
  const combined = `${title} ${artist}`.toLowerCase();
  for (const cKey of CLUSTER_PRIORITY) {
    const cluster = VIBE_CLUSTERS[cKey];
    if (cluster.keywords.some((kw) => combined.includes(kw))) {
      return cluster;
    }
  }
  return null;
}

const STOP_WORDS = new Set([
  'video',
  'official',
  'lyrical',
  'lyrics',
  'audio',
  'song',
  'songs',
  'full',
  'hd',
  'remix',
  'slowed',
  'reverb',
  'reloaded',
  'feat',
  'music',
  'mms',
  'track',
  'from',
  'version',
  'lofi',
  'original',
  'soundtrack',
  'ost',
  'tseries',
  'zeemusic',
  'sonymusic',
  'status',
  'mashup',
  'edit',
  '4k',
  '8k',
  'film',
  'movie',
  'cover',
  'unplugged',
  'remake',
  'ai',
  'male',
  'female',
  'duet',
  'karaoke',
  'instrumental',
  'acoustic',
  'clip',
  'scene'
]);

// Clean title words to detect duplicates
function extractCoreKeywords(t: string): string[] {
  return t
    .toLowerCase()
    .replace(/\(.*?\)/g, ' ')
    .replace(/\[.*?\]/g, ' ')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP_WORDS.has(w));
}

// Detect if candidate is the exact same song upload/cover/remix
export function isDuplicateSong(candidateTitle: string, currentTitle: string): boolean {
  if (!candidateTitle || !currentTitle) return false;
  const low1 = candidateTitle.toLowerCase().trim();
  const low2 = currentTitle.toLowerCase().trim();
  if (low1 === low2) return true;

  const w1 = extractCoreKeywords(candidateTitle);
  const w2 = extractCoreKeywords(currentTitle);
  if (w1.length === 0 || w2.length === 0) return false;

  const shared = w1.filter((w) => w2.includes(w));
  const remixOrDub = /(slowed|reverb|mashup|lofi|lo-fi|vostfr|castellano|unplugged|cover|karaoke|instrumental|8d audio|speed up|sped up|live!|performance|clip)/i;
  if (remixOrDub.test(low1) && shared.length >= 1) return true;

  const prefix1 = w1.slice(0, 2).join(' ');
  const prefix2 = w2.slice(0, 2).join(' ');
  if (prefix1.length >= 4 && prefix1 === prefix2) return true;

  if (w1.length >= 2 && w2.length >= 2) {
    if (w1[0] === w2[0] && (w1[1] === w2[1] || w1.slice(0, 3).includes(w2[1]))) return true;
  }

  if (shared.length >= Math.min(w1.length, w2.length) * 0.5) return true;
  return false;
}

// Universal 50/50 Smart Queue Generator (Same Artist Hits + Peer Artist Hits)
export function getLocalVibeTracks(currentId: string, title: string, artist: string): QueueTrack[] {
  const lowTitle = (title || '').toLowerCase();
  const lowArtist = (artist || '').toLowerCase();

  // 1. Identify matched seed artist from our 50-artist catalog
  const matchedArtist = ARTISTS_CATALOG.find((a) => {
    const aLow = a.name.toLowerCase();
    return lowArtist.includes(aLow) || aLow.includes(lowArtist) || lowTitle.includes(aLow);
  });

  // 2. Identify Vibe Cluster & Peer Artists
  const cluster = detectVibeCluster(title, artist);

  // Strict devotional isolation: NEVER mix Bollywood/Punjabi catalog tracks into Bhakti playback
  if (cluster?.id === 'bhakti_devotional') {
    return BHAKTI_BHAJAN_TRACKS.filter(
      (t) => t.id !== currentId && !isDuplicateSong(t.title, title)
    ).slice(0, 15);
  }

  // If no artist match in catalog AND cluster has no static peers (e.g. Haryanvi, Bhojpuri),
  // DO NOT poison queue with random Bollywood tracks! Return empty so live API populates it.
  if (!matchedArtist && (!cluster || cluster.peerArtistNames.length === 0)) {
    return [];
  }

  // 3. Bucket A: Same Artist Tracks (50%)
  const sameArtistTracks: QueueTrack[] = [];
  if (matchedArtist) {
    for (const st of matchedArtist.topTracks) {
      if (st.id === currentId || isDuplicateSong(st.title, title)) continue;
      sameArtistTracks.push({
        id: st.id,
        title: st.title,
        artist: matchedArtist.name,
        thumbnail: `https://img.youtube.com/vi/${st.id}/mqdefault.jpg`,
        duration: st.duration,
      });
      if (sameArtistTracks.length >= 6) break;
    }
  }

  // 4. Bucket B: Peer Artists in the Same Vibe Cluster (50%)
  const peerTracks: QueueTrack[] = [];
  const targetPeers = (cluster?.peerArtistNames || []).filter(
    (pName) => !matchedArtist || pName.toLowerCase() !== matchedArtist.name.toLowerCase()
  );

  for (const pName of targetPeers) {
    const pArtist = ARTISTS_CATALOG.find((a) => a.name.toLowerCase() === pName.toLowerCase());
    if (pArtist) {
      let addedForThisPeer = 0;
      for (const st of pArtist.topTracks) {
        if (st.id === currentId || isDuplicateSong(st.title, title)) continue;
        if (sameArtistTracks.some((s) => s.id === st.id) || peerTracks.some((p) => p.id === st.id)) continue;
        peerTracks.push({
          id: st.id,
          title: st.title,
          artist: pArtist.name,
          thumbnail: `https://img.youtube.com/vi/${st.id}/mqdefault.jpg`,
          duration: st.duration,
        });
        addedForThisPeer++;
        if (addedForThisPeer >= 2) break; // 2 signature hits per peer
      }
    }
  }

  // 5. Interleave 50/50: [SameArtist, Peer, SameArtist, Peer...]
  const results: QueueTrack[] = [];
  const maxLen = Math.max(sameArtistTracks.length, peerTracks.length);
  for (let i = 0; i < maxLen; i++) {
    if (i < sameArtistTracks.length) results.push(sameArtistTracks[i]);
    if (i < peerTracks.length) results.push(peerTracks[i]);
  }

  // 6. Supplement if total is low (< 8 tracks) and cluster has keywords
  if (results.length < 8 && cluster) {
    TOP_25_TRENDING_INDIAN.forEach((t) => {
      if (t.id === currentId || isDuplicateSong(t.title, title) || results.some((r) => r.id === t.id)) return;
      const comb = `${t.title} ${t.singers} ${t.movie}`.toLowerCase();
      if (cluster.keywords.some((kw) => comb.includes(kw))) {
        results.push({
          id: t.id,
          title: `${t.title} (${t.movie})`,
          artist: t.singers,
          thumbnail: t.thumbnail,
          duration: t.duration,
        });
      }
    });
  }

  return results.slice(0, 15);
}

export function isExcessiveDuration(dur?: string | number): boolean {
  if (!dur) return false;
  if (typeof dur === 'number') return dur > 1200;
  if (typeof dur === 'string') {
    const clean = dur.trim();
    if (!clean) return false;
    const parts = clean.split(':').map((p) => parseInt(p, 10));
    if (parts.length >= 3) return true;
    if (parts.length === 2 && parts[0] > 20) return true;
  }
  return false;
}

export function isMovieOrNonMusic(title: string, duration?: string | number): boolean {
  if (isExcessiveDuration(duration)) return true;
  if (!title) return false;
  const s = title.toLowerCase();

  // 1. Explicit full-length movies (Hindi, Bollywood, South, Action, etc.)
  const explicitFullMovieRegex =
    /(?:full\s+(?:hindi\s+|action\s+|south\s+|bollywood\s+)?(?:movie|film)|(?:hindi|bollywood|south)\s+full\s+(?:movie|film)|complete\s+movie|पूरी\s*(?:फिल्म|मूवी)|धमाकेदार\s*एक्शन\s*फिल्म|एक्शन\s*फिल्म|ब्लॉकबस्टर\s*हिंदी\s*(?:मूवी|film|फिल्म)|फुल\s*(?:मूवी|फिल्म))/i;
  if (explicitFullMovieRegex.test(s)) return true;

  // 2. General movie patterns (Blockbuster Film, Bollywood Movie, etc.)
  const generalMovieRegex =
    /(?:(?:hindi|bollywood|south)\s+(?:movie|film|movies)|blockbuster\s+(?:new\s+)?(?:movie|film|hindi\s+film)|हिंदी\s*(?:मूवी|फिल्म))/i;
  if (generalMovieRegex.test(s)) {
    const isSongIndicator = /(?:song|songs|audio|lyrical|video\s+song|track|soundtrack|ost)/i.test(s);
    if (!isSongIndicator) return true;
  }

  // 3. Non-music keywords
  const nonMusicPatterns = [
    'standup', 'stand-up', 'comedy', 'roast', 'vlog', 'prank', 'podcast', 'trailer',
    'teaser', 'interview', 'reaction', 'episode', 'review', 'behind the scene', 'making of', 'cricket'
  ];
  if (nonMusicPatterns.some((nm) => s.includes(nm))) return true;

  return false;
}

export function isCandidateMatchingCluster(
  candidateTitle: string,
  candidateArtist: string,
  cluster: VibeCluster | null
): boolean {
  if (isMovieOrNonMusic(candidateTitle)) return false;
  if (!cluster) return true;
  const combined = `${candidateTitle} ${candidateArtist}`.toLowerCase();

  if (cluster.id === 'haryanvi') {
    const hindiRomanceBlocklist = [
      'arijit', 'atif aslam', 'kk', 'mohit chauhan', 'pritam', 'lata mangeshkar', 'tamasha',
      'tum hi ho', 'channa mereya', 'kesariya', 'lo-fi', 'ghazal', 'jagjit'
    ];
    if (hindiRomanceBlocklist.some((b) => combined.includes(b))) return false;
    return true;
  }

  if (cluster.id === 'bhojpuri') {
    const nonBhojpuriBlocklist = [
      'arijit', 'atif aslam', 'kk', 'mohit chauhan', 'pritam', 'lata mangeshkar', 'taylor swift'
    ];
    if (nonBhojpuriBlocklist.some((b) => combined.includes(b))) return false;
    return true;
  }

  if (cluster.id === 'bhakti_devotional') {
    const nonBhaktiBlocklist = [
      'remix', 'dj ', 'party', 'club', 'drill', 'rap', 'hip hop', 'hip-hop', 'lofi', 'lo-fi',
      'slowed', 'reverb', 'item song', 'sharab', 'peg', 'daaru', 'mashup', 'club mix', 'disco'
    ];
    if (nonBhaktiBlocklist.some((b) => combined.includes(b))) return false;
    return true;
  }

  if (cluster.id === 'ghazal_soul') {
    const ghazalBlocklist = [
      'party', 'disco', 'dj ', 'remix', 'rap', 'hip hop', 'hip-hop', 'rock', 'drill',
      'club', 'edm', 'item song', 'honey singh', 'badshah', 'bhangra'
    ];
    return !ghazalBlocklist.some((m) => combined.includes(m));
  }

  if (cluster.id === 'sad_heartbreak') {
    const sadBlocklist = [
      'party', 'disco', 'dj ', 'club', 'item song', 'bhangra', 'dance number', 'badtameez',
      'nachde', 'lungi dance', 'chaar botal', 'kesariya', 'i am in love', 'pehli nazar',
      'hawayein', 'tajdar', 'zara sa', 'kya mujhe pyaar', 'kun faya', 'mast magan',
      'subhanallah', 'tum se hi', 'dil diyan gallan', 'brown rang', 'blue eyes', 'lover'
    ];
    return !sadBlocklist.some((m) => combined.includes(m));
  }

  if (cluster.id === 'travel_safar') {
    const travelBlocklist = [
      'bhajan', 'aarti', 'chalisa', 'item song', 'dj remix', 'rona', 'sad mashup'
    ];
    return !travelBlocklist.some((m) => combined.includes(m));
  }

  if (cluster.id === 'sufi_soul') {
    const sufiBlocklist = [
      'party', 'disco', 'dj ', 'remix', 'rap', 'hip hop', 'hip-hop', 'item song',
      'club', 'honey singh', 'badshah', 'rock'
    ];
    return !sufiBlocklist.some((m) => combined.includes(m));
  }

  if (cluster.id === 'modern_romance' || cluster.id === 'nostalgia_90s') {
    const romanceBlocklist = [
      'disco', 'hard rock', 'heavy metal', 'dj ', 'club mix', 'rap ', 'hip hop', 'hip-hop',
      'drill', 'item song', 'edm', 'bhangra', 'honey singh', 'badshah', 'bhajan', 'aarti',
      'tajdar', 'kun faya', 'khwaja', 'qawwali', 'channa mereya', 'bekhayali', 'mann bharya',
      'tujhe bhula diya', 'pachtaoge', 'thukra ke'
    ];
    return !romanceBlocklist.some((m) => combined.includes(m));
  }

  if (cluster.id === 'golden_vintage') {
    const modernBlocklist = [
      'tamasha', 'arijit', 'badshah', 'ap dhillon', 'pritam', 'shreya ghoshal', 'jubin',
      'neha kakkar', 'tony kakkar', 'raftaar', 'mc stan', 'emiway', 'seedhe maut',
      'darshan raval', 'anuv jain', 'prateek kuhad', 'diljit', 'karan aujla', 'shubh',
      'kabir singh', 'animal', 'brahmastra', 'jawan', 'pathaan', 'pushpa', 'reels',
      'shorts', '2020', '2021', '2022', '2023', '2024', '2025', 'jab we met'
    ];
    if (modernBlocklist.some((m) => combined.includes(m))) return false;
    return true;
  }

  if (cluster.id === 'party_hiphop' || cluster.id === 'punjabi_swag') {
    const slowBlocklist = [
      'bhajan', 'aarti', 'ghazal', 'sad version', 'unplugged', 'lata mangeshkar',
      'jagjit singh', 'mukesh', 'old hindi', 'purane'
    ];
    if (slowBlocklist.some((m) => combined.includes(m))) return false;
    return true;
  }

  if (cluster.id === 'indie_sukoon') {
    const loudBlocklist = ['party', 'disco', 'dj ', 'remix', 'drill', 'hip hop', 'hip-hop', 'trap', 'item song'];
    if (loudBlocklist.some((m) => combined.includes(m))) return false;
    return true;
  }

  return true;
}

// Fetch YouTube Up Next related songs with duplicate song filter & verified local blending
export async function fetchRelatedVibeQueue(
  videoId: string,
  title: string,
  artist: string,
  options?: { relaxCluster?: boolean }
): Promise<QueueTrack[]> {
  const cluster = detectVibeCluster(title, artist);
  try {
    const res = await fetch(
      `/api/related?v=${encodeURIComponent(videoId)}&title=${encodeURIComponent(title)}&artist=${encodeURIComponent(artist || '')}`
    );
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.results) && data.results.length > 0) {
        const collectCandidates = (enforceCluster: boolean): QueueTrack[] => {
          const queue: QueueTrack[] = [];
          for (const item of data.results) {
            if (item.id === videoId || isDuplicateSong(item.title, title)) continue;
            if (enforceCluster && !isCandidateMatchingCluster(item.title, item.artist, cluster)) continue;
            if (queue.some((q) => q.id === item.id || isDuplicateSong(q.title, item.title))) continue;
            queue.push({
              id: item.id,
              title: item.title,
              artist: item.artist,
              duration: item.duration,
              thumbnail: item.thumbnail || `https://img.youtube.com/vi/${item.id}/mqdefault.jpg`,
            });
          }
          return queue;
        };

        const strictQueue = options?.relaxCluster ? [] : collectCandidates(true);
        if (strictQueue.length > 0) {
          return strictQueue.slice(0, 20);
        }

        const relaxedQueue = collectCandidates(false);
        if (relaxedQueue.length > 0) {
          return relaxedQueue.slice(0, 20);
        }
      }
    }
  } catch {
    // API endpoint unavailable (e.g. offline) -> fallback below
  }

  // Fallback to local smart vibe classification
  return getLocalVibeTracks(videoId, title, artist);
}

export interface PersonalizedSuggestionsResult {
  subtitle: string;
  tracks: QueueTrack[];
}

/**
 * Build 18 personalized horizontal-carousel suggestions from likedSongs + recentHistory
 * (or a diverse curated mix for brand-new listeners). Clicking any card starts an
 * unlimited radio queue via isVibeRadioMode=true.
 */
export function getPersonalizedSuggestions(params: {
  recentHistory: Array<{ id: string; title: string; artist: string; thumbnail?: string; duration?: string | number }>;
  likedSongs: Array<{ id: string; title: string; artist: string; thumbnail?: string; duration?: string | number }>;
  top25Tracks?: Array<{ id: string; title: string; singers: string; movie?: string; thumbnail: string; duration?: string }>;
  offset?: number;
}): PersonalizedSuggestionsResult {
  const { recentHistory, likedSongs, top25Tracks = [], offset = 0 } = params;
  const seeds = [...likedSongs.slice(0, 2), ...recentHistory.slice(0, 3)];
  const collected: QueueTrack[] = [];
  const seenIds = new Set<string>();

  const pushUnique = (item: QueueTrack) => {
    if (!item.id || seenIds.has(item.id)) return;
    if (collected.some((c) => isDuplicateSong(c.title, item.title))) return;
    seenIds.add(item.id);
    collected.push({
      ...item,
      thumbnail: item.thumbnail || `https://img.youtube.com/vi/${item.id}/mqdefault.jpg`,
    });
  };

  let subtitle = 'Handpicked Bollywood & Melodic mix • Tap any song for radio';
  const chartSource = top25Tracks.length > 0 ? top25Tracks : TOP_25_TRENDING_INDIAN;
  let primaryCluster: VibeCluster | null = null;

  if (seeds.length > 0) {
    let matchedPrimarySeed: (typeof seeds)[number] | null = null;
    for (let sIdx = 0; sIdx < seeds.length; sIdx++) {
      const seed = seeds[(sIdx + offset) % seeds.length];
      const matches = getLocalVibeTracks(seed.id, seed.title, seed.artist);
      if (matches.length > 0 && !matchedPrimarySeed) {
        matchedPrimarySeed = seed;
        primaryCluster = detectVibeCluster(seed.title, seed.artist);
      }
      // Only merge tracks from seeds that match the primary mood (no jarring mood jumps)
      for (const m of matches) {
        if (!primaryCluster || isCandidateMatchingCluster(m.title, m.artist, primaryCluster)) {
          pushUnique(m);
        }
      }
      if (collected.length >= 32) break;
    }

    if (collected.length > 0 && matchedPrimarySeed) {
      subtitle = primaryCluster
        ? `Based on your vibe • ${primaryCluster.name}`
        : `Inspired by ${matchedPrimarySeed.artist || matchedPrimarySeed.title}`;
    }
  }

  // Cold-start or mood-cohesive artist fill (NEVER blindly mix Party/Disco/Rap into Romance/Sad/Ghazal)
  const cohesiveStarterArtists = [
    'Arijit Singh', 'Pritam', 'Atif Aslam', 'KK', 'Shreya Ghoshal', 'Mohit Chauhan',
    'Kumar Sanu', 'Udit Narayan', 'A.R. Rahman', 'Lucky Ali', 'Anuv Jain', 'Jasleen Royal'
  ];
  const targetArtistNames =
    primaryCluster && primaryCluster.peerArtistNames.length > 0
      ? primaryCluster.peerArtistNames
      : cohesiveStarterArtists;

  if (collected.length < 32 && ARTISTS_CATALOG.length > 0) {
    const matchedArtists = ARTISTS_CATALOG.filter((a) =>
      targetArtistNames.some((n) => a.name.toLowerCase() === n.toLowerCase())
    );
    const pool = matchedArtists.length > 0 ? matchedArtists : ARTISTS_CATALOG.slice(0, 10);
    for (let round = 0; round < 5 && collected.length < 32; round++) {
      for (let i = 0; i < pool.length && collected.length < 32; i++) {
        const art = pool[(i + offset) % pool.length];
        const track = art.topTracks?.[round % (art.topTracks?.length || 1)];
        if (!track) continue;
        if (primaryCluster && !isCandidateMatchingCluster(track.title, art.name, primaryCluster)) continue;
        pushUnique({
          id: track.id,
          title: track.title,
          artist: art.name,
          thumbnail: `https://img.youtube.com/vi/${track.id}/mqdefault.jpg`,
          duration: track.duration,
        });
      }
    }
  }

  if (collected.length < 32 && chartSource.length > 0) {
    const start = (offset * 5) % chartSource.length;
    for (let i = 0; i < chartSource.length; i++) {
      const t = chartSource[(start + i) % chartSource.length];
      if (primaryCluster && !isCandidateMatchingCluster(t.title, t.singers, primaryCluster)) continue;
      pushUnique({
        id: t.id,
        title: t.title,
        artist: t.singers,
        thumbnail: t.thumbnail || `https://img.youtube.com/vi/${t.id}/mqdefault.jpg`,
        duration: t.duration,
      });
      if (collected.length >= 32) break;
    }
  }

  return {
    subtitle,
    tracks: collected.slice(0, 32),
  };
}

/**
 * Strictly verified 1990–1999 Indian classics curated without overlapping
 * Mood & Vibe Stations (such as Deluxe Salon).
 */
export const BEST_OF_90S_TRACKS: QueueTrack[] = [
  { id: 'Ui5lR_YxNTM', title: 'Sochenge Tumhe Pyaar', artist: 'Kumar Sanu', duration: '6:25', thumbnail: 'https://img.youtube.com/vi/Ui5lR_YxNTM/mqdefault.jpg' },
  { id: 'n_oP9Onj0r0', title: 'Jaadu Teri Nazar', artist: 'Udit Narayan', duration: '2:38', thumbnail: 'https://img.youtube.com/vi/n_oP9Onj0r0/mqdefault.jpg' },
  { id: '9EodaUmLhAI', title: 'Chaiyya Chaiyya', artist: 'A.R. Rahman, Sukhwinder Singh', duration: '6:54', thumbnail: 'https://img.youtube.com/vi/9EodaUmLhAI/mqdefault.jpg' },
  { id: 'EP5A8TwE6CQ', title: 'Jo Haal Dil Ka', artist: 'Kumar Sanu, Alka Yagnik', duration: '4:24', thumbnail: 'https://img.youtube.com/vi/EP5A8TwE6CQ/mqdefault.jpg' },
  { id: 'wOGKW1IL8IU', title: 'O Sanam', artist: 'Lucky Ali', duration: '3:44', thumbnail: 'https://img.youtube.com/vi/wOGKW1IL8IU/mqdefault.jpg' },
  { id: 'jD3SGW0NHY0', title: 'Chand Se Parda Kijiye', artist: 'Kumar Sanu', duration: '6:13', thumbnail: 'https://img.youtube.com/vi/jD3SGW0NHY0/mqdefault.jpg' },
  { id: 'B77UXAuKUm4', title: 'Hoshwalon Ko Khabar Kya', artist: 'Jagjit Singh', duration: '5:05', thumbnail: 'https://img.youtube.com/vi/B77UXAuKUm4/mqdefault.jpg' },
  { id: '6Ma7xfGTAhc', title: 'Tumhein Apna Banane Ki Kasam', artist: 'Kumar Sanu, Anuradha Paudwal', duration: '6:49', thumbnail: 'https://img.youtube.com/vi/6Ma7xfGTAhc/mqdefault.jpg' },
  { id: 'fBylcT-TWZw', title: 'Bas Ek Sanam Chahiye', artist: 'Kumar Sanu', duration: '6:11', thumbnail: 'https://img.youtube.com/vi/fBylcT-TWZw/mqdefault.jpg' },
  { id: '_KOVzFV2QjM', title: 'Dekha Hai Aise Bhi', artist: 'Lucky Ali', duration: '4:00', thumbnail: 'https://img.youtube.com/vi/_KOVzFV2QjM/mqdefault.jpg' },
  { id: 'lZ2C5w2jQHk', title: 'Dil Kya Kare', artist: 'Udit Narayan, Alka Yagnik', duration: '4:28', thumbnail: 'https://img.youtube.com/vi/lZ2C5w2jQHk/mqdefault.jpg' },
  { id: 'DeSa4z6rV9c', title: 'Mera Chand Mujhe Aaya Hai Nazar', artist: 'Kumar Sanu', duration: '6:06', thumbnail: 'https://img.youtube.com/vi/DeSa4z6rV9c/mqdefault.jpg' },
  { id: 'KgoJ1aK1AgY', title: 'Kitni Haseen Zindagi', artist: 'Lucky Ali', duration: '4:17', thumbnail: 'https://img.youtube.com/vi/KgoJ1aK1AgY/mqdefault.jpg' },
  { id: 'vf0au_2CYYE', title: 'Jhuki Jhuki Nazar Teri Kamaal', artist: 'Udit Narayan, Alka Yagnik', duration: '7:20', thumbnail: 'https://img.youtube.com/vi/vf0au_2CYYE/mqdefault.jpg' },
  { id: 'HbOCFkEdrbI', title: 'Chithi Na Koi Sandesh', artist: 'Jagjit Singh', duration: '6:54', thumbnail: 'https://img.youtube.com/vi/HbOCFkEdrbI/mqdefault.jpg' },
  { id: 'WBzG-Mcn4Ko', title: 'Tumhari Nazron Mein Humne Dekha', artist: 'Kumar Sanu, Asha Bhosle', duration: '5:02', thumbnail: 'https://img.youtube.com/vi/WBzG-Mcn4Ko/mqdefault.jpg' },
  { id: 'sc4-3M_NVdA', title: 'Gori Teri Aankhen', artist: 'Lucky Ali, Kavita Krishnamurthy', duration: '4:45', thumbnail: 'https://img.youtube.com/vi/sc4-3M_NVdA/mqdefault.jpg' },
  { id: 'dbVYiSB58uo', title: 'Jab Haal E Dil Tumse Kehne Ko', artist: 'Alka Yagnik', duration: '6:16', thumbnail: 'https://img.youtube.com/vi/dbVYiSB58uo/mqdefault.jpg' },
  { id: 'yl8_Iryb00w', title: 'Jab Koi Baat Bigad Jaye', artist: 'Kumar Sanu, Sadhana Sargam', thumbnail: 'https://img.youtube.com/vi/yl8_Iryb00w/mqdefault.jpg' },
  { id: 'KC-DuX51NY0', title: 'Yeh Kaali Kaali Aankhen', artist: 'Kumar Sanu, Anu Malik', thumbnail: 'https://img.youtube.com/vi/KC-DuX51NY0/mqdefault.jpg' },
  { id: 'fT4vP4PnLxg', title: 'Tu Cheez Badi Hai Mast Mast', artist: 'Udit Narayan, Kavita Krishnamurthy', thumbnail: 'https://img.youtube.com/vi/fT4vP4PnLxg/mqdefault.jpg' },
  { id: 'OsBqRHx2JAA', title: 'Chhupana Bhi Nahi Aata', artist: 'Vinod Rathod', thumbnail: 'https://img.youtube.com/vi/OsBqRHx2JAA/mqdefault.jpg' },
  { id: 'qAdvxu736jg', title: 'Aisi Deewangi Dekhi Nahi Kahi', artist: 'Alka Yagnik, Vinod Rathod', thumbnail: 'https://img.youtube.com/vi/qAdvxu736jg/mqdefault.jpg' },
  { id: 'G_9i_8sx1EM', title: 'Kuchh Na Kaho', artist: 'Kumar Sanu', thumbnail: 'https://img.youtube.com/vi/G_9i_8sx1EM/mqdefault.jpg' },
  { id: '4pNCnlN0fo4', title: 'Tu Mile Dil Khile', artist: 'Kumar Sanu, Alka Yagnik', thumbnail: 'https://img.youtube.com/vi/4pNCnlN0fo4/mqdefault.jpg' },
  { id: 'Iw5xbunjgSg', title: 'Roja Jaaneman', artist: 'Hariharan, S.P. Balasubrahmanyam', thumbnail: 'https://img.youtube.com/vi/Iw5xbunjgSg/mqdefault.jpg' },
  { id: 'PUO7_Gi6ipg', title: 'Baazigar O Baazigar', artist: 'Kumar Sanu, Alka Yagnik', thumbnail: 'https://img.youtube.com/vi/PUO7_Gi6ipg/mqdefault.jpg' },
];

/**
 * Verified HTTP 200 Bhakti & Bhajan tracks (Aarti, Chalisa, Mantras & Devotional Bhajans).
 * Strict devotional-only isolation ensures Bollywood/Punjabi songs never enter Bhakti queue.
 */
export const BHAKTI_BHAJAN_TRACKS: QueueTrack[] = [
  { id: 'AETFvQonfV8', title: 'Shree Hanuman Chalisa', artist: 'Hariharan, Gulshan Kumar', thumbnail: 'https://img.youtube.com/vi/AETFvQonfV8/mqdefault.jpg' },
  { id: 'S980-z1qx3g', title: 'Shiv Tandav Stotram', artist: 'Shankar Mahadevan', thumbnail: 'https://img.youtube.com/vi/S980-z1qx3g/mqdefault.jpg' },
  { id: 'pzzPowh241o', title: 'Achyutam Keshavam Krishna Damodaram', artist: 'Spiritual Mantra', thumbnail: 'https://img.youtube.com/vi/pzzPowh241o/mqdefault.jpg' },
  { id: 'RZK30grtV-0', title: 'Har Har Shambhu Shiv Mahadeva', artist: 'Abhilipsa Panda, Jeetu Sharma', thumbnail: 'https://img.youtube.com/vi/RZK30grtV-0/mqdefault.jpg' },
  { id: 'q5PmN7SuUkY', title: 'Mere Ghar Ram Aaye Hain', artist: 'Jubin Nautiyal, Payal Dev', thumbnail: 'https://img.youtube.com/vi/q5PmN7SuUkY/mqdefault.jpg' },
  { id: 'Tl4bQBfOtbg', title: 'Ram Siya Ram', artist: 'Sachet-Parampara', thumbnail: 'https://img.youtube.com/vi/Tl4bQBfOtbg/mqdefault.jpg' },
  { id: 'nwRoHC83wx0', title: 'Gayatri Mantra (108 Times)', artist: 'Anuradha Paudwal', thumbnail: 'https://img.youtube.com/vi/nwRoHC83wx0/mqdefault.jpg' },
  { id: '3ucCEjXS9n8', title: 'Om Jai Jagdish Hare Aarti', artist: 'Anuradha Paudwal', thumbnail: 'https://img.youtube.com/vi/3ucCEjXS9n8/mqdefault.jpg' },
  { id: 'CmaMIQGZefo', title: 'Aigiri Nandini (Mahishasura Mardini)', artist: 'Madhubanti Bagchi', thumbnail: 'https://img.youtube.com/vi/CmaMIQGZefo/mqdefault.jpg' },
  { id: 'gaJR15qWTDA', title: 'Mera Bhola Hai Bhandari', artist: 'Hansraj Raghuwanshi', thumbnail: 'https://img.youtube.com/vi/gaJR15qWTDA/mqdefault.jpg' },
  { id: '1qmPNot9NJs', title: 'Shri Krishna Govind Hare Murari', artist: 'Jubin Nautiyal', thumbnail: 'https://img.youtube.com/vi/1qmPNot9NJs/mqdefault.jpg' },
  { id: '-7P-c1mZDBQ', title: 'Haare Ka Sahara Mera Shyam', artist: 'Raj Pareek', thumbnail: 'https://img.youtube.com/vi/-7P-c1mZDBQ/mqdefault.jpg' },
  { id: 'eVzyOEhTBy8', title: 'Payoji Maine Ram Ratan Dhan Payo', artist: 'Lata Mangeshkar', thumbnail: 'https://img.youtube.com/vi/eVzyOEhTBy8/mqdefault.jpg' },
  { id: '5okmVjPW6IQ', title: 'Tumhi Ho Mata Pita Tumhi Ho', artist: 'Prarthana Bhajan', thumbnail: 'https://img.youtube.com/vi/5okmVjPW6IQ/mqdefault.jpg' },
  { id: 'yALvgZi-84o', title: 'Namo Namo Shankara', artist: 'Amit Trivedi', thumbnail: 'https://img.youtube.com/vi/yALvgZi-84o/mqdefault.jpg' },
  { id: '3TylP-ux8W0', title: 'Ram Aayenge', artist: 'Vishal Mishra, Payal Dev', thumbnail: 'https://img.youtube.com/vi/3TylP-ux8W0/mqdefault.jpg' },
  { id: 'Hy55Ij78amM', title: 'Hey Ram Hey Ram (Shri Ram Dhun)', artist: 'Jagjit Singh', thumbnail: 'https://img.youtube.com/vi/Hy55Ij78amM/mqdefault.jpg' },
  { id: '61EGpAy4Ids', title: 'Radhe Radhe Barsane Wali Radhe', artist: 'Vipul Music Bhakti', thumbnail: 'https://img.youtube.com/vi/61EGpAy4Ids/mqdefault.jpg' },
  { id: 'HH_a6aRO1TE', title: 'Sankat Mochan Hanuman Ashtak', artist: 'Hariharan', thumbnail: 'https://img.youtube.com/vi/HH_a6aRO1TE/mqdefault.jpg' },
];

export type HomeMoodPillId =
  | 'all'
  | 'romance'
  | 'heartbreak'
  | 'lofi'
  | 'long_drive'
  | 'ghazal'
  | 'party'
  | 'attitude'
  | 'retro_90s'
  | 'sufi'
  | 'bhakti';

export interface HomeMoodPill {
  id: HomeMoodPillId;
  label: string;
  mixTitle: string;
  subtitle: string;
}

export const HOME_MOOD_PILLS: HomeMoodPill[] = [
  { id: 'all', label: 'All', mixTitle: 'Suggested For You', subtitle: '' },
  { id: 'romance', label: 'Romance', mixTitle: 'Romance & Deep Love Mix', subtitle: 'Melodic Bollywood love hits • Tap any song for mood radio' },
  { id: 'heartbreak', label: 'Heartbreak', mixTitle: 'Heartbreak & Sad Mix', subtitle: 'Emotional & dard bhare gaane • Zero party interruptions' },
  { id: 'lofi', label: 'Lo-Fi & Chill', mixTitle: 'Lo-Fi, Chill & Late Night', subtitle: 'Soft acoustic, rainy & cozy late-night vibes' },
  { id: 'long_drive', label: 'Long Drive', mixTitle: 'Long Drive & Safar Mix', subtitle: 'Highway road trip & feel-good safar tracks' },
  { id: 'ghazal', label: 'Ghazal', mixTitle: 'Ghazal & Mehfil Mix', subtitle: 'Jagjit Singh, Pankaj Udhas & soulful timeless ghazals' },
  { id: 'party', label: 'Party', mixTitle: 'Party & Desi Beats', subtitle: 'High-energy dance, club & celebration bangers' },
  { id: 'attitude', label: 'Attitude', mixTitle: 'Attitude & Workout Mix', subtitle: 'Punjabi swag, gym energy & beast-mode tracks' },
  { id: 'retro_90s', label: '90s', mixTitle: '90s Magic & Retro', subtitle: 'Kumar Sanu, Udit, Alka & golden cassette classics' },
  { id: 'sufi', label: 'Sufi', mixTitle: 'Sufi & Roohani Soul', subtitle: 'Nusrat, Rahat, A.R. Rahman & spiritual sukoon' },
  { id: 'bhakti', label: 'Bhakti', mixTitle: 'Bhakti & Bhajan', subtitle: 'Aarti, Hanuman Chalisa, mantras & morning peace' },
];

const MOOD_PILL_ARTISTS: Record<Exclude<HomeMoodPillId, 'all'>, string[]> = {
  romance: ['Arijit Singh', 'Atif Aslam', 'KK', 'Shreya Ghoshal', 'Pritam', 'Armaan Malik', 'Jubin Nautiyal', 'Sachet-Parampara'],
  heartbreak: ['B Praak', 'Arijit Singh', 'Atif Aslam', 'Darshan Raval', 'Mithoon', 'Jubin Nautiyal', 'KK'],
  lofi: ['Anuv Jain', 'Prateek Kuhad', 'Jasleen Royal', 'Lucky Ali', 'Amit Trivedi', 'Mohit Chauhan'],
  long_drive: ['Mohit Chauhan', 'Lucky Ali', 'Pritam', 'Shankar-Ehsaan-Loy', 'Amit Trivedi', 'Sanam'],
  ghazal: ['Jagjit Singh', 'Rahat Fateh Ali Khan', 'Nusrat Fateh Ali Khan', 'Lata Mangeshkar'],
  party: ['Yo Yo Honey Singh', 'Badshah', 'Mika Singh', 'Neha Kakkar', 'Diljit Dosanjh', 'Vishal-Shekhar'],
  attitude: ['Sidhu Moose Wala', 'Diljit Dosanjh', 'Karan Aujla', 'AP Dhillon', 'Shubh', 'King', 'Badshah'],
  retro_90s: ['Kumar Sanu', 'Udit Narayan', 'Alka Yagnik', 'Sonu Nigam', 'Lata Mangeshkar', 'Kishore Kumar'],
  sufi: ['A.R. Rahman', 'Rahat Fateh Ali Khan', 'Nusrat Fateh Ali Khan', 'Javed Ali'],
  bhakti: [],
};

const MOOD_SCORE_RULES: Record<
  Exclude<HomeMoodPillId, 'all' | 'bhakti' | 'retro_90s'>,
  {
    strongInclude: string[];
    mediumInclude: string[];
    exclude: string[];
  }
> = {
  romance: {
    strongInclude: [
      'kesariya', 'tum hi ho', 'pehli nazar', 'hawayein', 'raabta', 'shayad', 'i am in love',
      'kya mujhe pyaar', 'zara sa', 'tera ban jaunga', 'tum se hi', 'dil diyan gallan',
      'pee loon', 'tujh mein rab', 'mast magan', 'subhanallah', 'tere sang yaara',
      'jeene laga hoon', 'kaun tujhe', 'janam janam', 'bol do na zara', 'humsafar',
      'saathiya', 'tera chehra', 'ae mere humsafar', 'sochta hoon', 'muskurane',
      'samjhawan', 'zaalima', 'itni si baat', 'gerua', 'sanam re', 'khamoshiyan'
    ],
    mediumInclude: ['love', 'pyaar', 'ishq', 'mohabbat', 'dil', 'sanam', 'romantic', 'jaan'],
    exclude: [
      'tajdar', 'kun faya', 'khwaja', 'qawwali', 'channa mereya', 'agar tum saath',
      'aadat', 'humnava', 'bekhayali', 'tujhe bhula', 'mann bharya', 'filhall',
      'pachtaoge', 'thukra ke', 'sad', 'dard', 'bewafa', 'party', 'club', 'dj '
    ],
  },
  heartbreak: {
    strongInclude: [
      'channa mereya', 'agar tum saath', 'aadat', 'humnava', 'tujhe bhula', 'mann bharya',
      'filhall', 'phir bhi tumko', 'khairiyat', 'humdard', 'bekhayali', 'ae dil hai mushkil',
      'hamari adhuri', 'tera yaar hoon', 'pachtaoge', 'lut gaye', 'banjaara', 'ranjha',
      'main dhoondne', 'thukra ke', 'tu jaane na', 'jo bheji thi dua', 'dil de diya',
      'aate rehte hain', 'zindagi ch koi', 'dard', 'judai', 'bewafa', 'tanhai', 'sad',
      'broken', 'rona', 'b praak', 'bhula dena', 'sunn raha hai', 'kabira'
    ],
    mediumInclude: ['yaad', 'alvida', 'chhod', 'aansoo', 'tanhai', 'alone', 'missing'],
    exclude: [
      'kesariya', 'i am in love', 'pehli nazar', 'hawayein', 'tajdar', 'zara sa',
      'kya mujhe pyaar', 'kun faya', 'brown rang', 'blue eyes', 'lover', 'party',
      'dance', 'club', 'bhangra', 'mast magan', 'subhanallah', 'dil diyan gallan'
    ],
  },
  lofi: {
    strongInclude: [
      'baarishein', 'husn', 'alag aasmaan', 'kasoor', 'kho gaye', 'heeriye', 'o sanam',
      'choo lo', 'gul', 'jo tum mere ho', 'cold/mess', 'lo-fi', 'lofi', 'acoustic',
      'sukoon', 'anuv jain', 'prateek kuhad', 'jasleen royal', 'sahiba', 'aankhon se batana',
      'mazaak', 'riha', 'sham', 'dekha hai aise bhi'
    ],
    mediumInclude: ['chill', 'rain', 'baarish', 'night', 'moon', 'unplugged', 'soft'],
    exclude: ['party', 'dj ', 'club', 'bhangra', 'item song', 'drill', 'rap'],
  },
  long_drive: {
    strongInclude: [
      'ilahi', 'safarnama', 'phir se ud chala', 'khaabon ke parinday', 'dil chahta hai',
      'hairat', 'yun hi chala', 'patakha guddi', 'zindagi ek safar', 'matargashti',
      'love you zindagi', 'musafir', 'sooraj dooba', 'senorita', 'aaj kal zindagi',
      'kabira', 'karwaan', 'tanha dil', 'gori teri aankhen', 'kitni haseen zindagi',
      'long drive', 'highway', 'road trip', 'safar'
    ],
    mediumInclude: ['zindagi', 'ud chala', 'parinday', 'chahta hai', 'raahi', 'manzil'],
    exclude: ['bhajan', 'aarti', 'chalisa', 'rona', 'sad mashup', 'dj remix', 'item song'],
  },
  ghazal: {
    strongInclude: [
      'hoshwalon ko', 'chithi na koi', 'tum itna jo', 'jhuki jhuki', 'hothon se chhu',
      'kagaz ki kashti', 'chandi jaisa rang', 'aahista', 'kal chaudhvin', 'woh kagaz',
      'jagjit singh', 'pankaj udhas', 'ghulam ali', 'mehdi hassan', 'talat aziz',
      'ghazal', 'mehfil', 'ek pyar ka nagma'
    ],
    mediumInclude: ['shayari', 'nazm', 'gazal'],
    exclude: ['party', 'disco', 'dj ', 'rap', 'hip hop', 'drill', 'club', 'bhangra', 'remix'],
  },
  party: {
    strongInclude: [
      'brown rang', 'lover', 'tauba tauba', 'blue eyes', 'desi kalakaar', 'dj waley',
      'kar gayi chull', 'kala chashma', 'badtameez dil', 'balam pichkari', 'london thumakda',
      'gallan goodiyaan', 'ghungroo', 'nashe si', 'proper patola', 'high rated gabru',
      'aankh marey', 'jugnu', 'party all night', 'lungi dance', 'saturday saturday',
      'one bottle down', 'dope shope', 'angreji beat', 'char botal', 'sunny sunny'
    ],
    mediumInclude: ['party', 'dance', 'club', 'dj', 'beat', 'patola', 'nach', 'disco'],
    exclude: ['bin tere', 'channa mereya', 'humnava', 'aadat', 'tajdar', 'kun faya', 'bhajan', 'ghazal'],
  },
  attitude: {
    strongInclude: [
      '295', 'so high', 'last ride', 'cheques', 'baller', 'no love', 'elevated',
      'brown munde', 'excuses', 'softly', 'winning speech', '52 bars', 'still rollin',
      'dior', 'goat', 'born to shine', 'same beef', 'levels', 'chorni', 'hass hass',
      'old skool', 'never fold', 'one love', 'king shit', 'dawgs'
    ],
    mediumInclude: ['sidhu', 'shubh', 'karan aujla', 'ap dhillon', 'swag', 'jatt', 'boss', 'gang'],
    exclude: ['channa mereya', 'tum hi ho', 'bhajan', 'aarti', 'ghazal', 'humnava'],
  },
  sufi: {
    strongInclude: [
      'kun faya', 'tajdar', 'o re piya', 'afreen', 'arziyan', 'khwaja', 'maula mere',
      'piya haji', 'chhap tilak', 'noor e khuda', 'noor-e-khuda', 'saiyyan', 'teri deewani',
      'allah ke bande', 'mere rashke qamar', 'tumhe dillagi', 'bhar do jholi',
      'namo namo', 'iktara', 'tere bin', 'sufi', 'qawwali'
    ],
    mediumInclude: ['maula', 'rabba', 'khuda', 'rooh', 'piya', 'nusrat', 'rahat fateh'],
    exclude: ['party', 'disco', 'dj ', 'rap', 'hip hop', 'club', 'bhangra', 'item song'],
  },
};

export function getTracksForMoodPill(
  moodId: Exclude<HomeMoodPillId, 'all'>,
  recentlyPlayedIds: string[] = []
): QueueTrack[] {
  if (moodId === 'bhakti') {
    return BHAKTI_BHAJAN_TRACKS.slice(0, 25);
  }
  if (moodId === 'retro_90s') {
    return BEST_OF_90S_TRACKS.slice(0, 25);
  }

  const clusterMap: Record<Exclude<HomeMoodPillId, 'all' | 'bhakti' | 'retro_90s'>, VibeCluster> = {
    romance: VIBE_CLUSTERS.modern_romance,
    heartbreak: VIBE_CLUSTERS.sad_heartbreak,
    lofi: VIBE_CLUSTERS.indie_sukoon,
    long_drive: VIBE_CLUSTERS.travel_safar,
    ghazal: VIBE_CLUSTERS.ghazal_soul,
    party: VIBE_CLUSTERS.party_hiphop,
    attitude: VIBE_CLUSTERS.punjabi_swag,
    sufi: VIBE_CLUSTERS.sufi_soul,
  };

  const cluster = clusterMap[moodId];
  const rules = MOOD_SCORE_RULES[moodId];
  const preferredArtists = MOOD_PILL_ARTISTS[moodId] || [];
  const recentSet = new Set(recentlyPlayedIds);

  // Score every verified catalog track (0-100) and keep ONLY relevance >= 75
  const scored: Array<{ track: QueueTrack; score: number }> = [];
  const seenIds = new Set<string>();

  for (const art of ARTISTS_CATALOG) {
    const isMoodArtist = preferredArtists.some(
      (n) => aNameMatch(art.name, n)
    );
    for (const t of art.topTracks || []) {
      if (!t.id || seenIds.has(t.id)) continue;
      if (!isCandidateMatchingCluster(t.title, art.name, cluster)) continue;

      const comb = `${t.title} ${art.name}`.toLowerCase();
      if (rules.exclude.some((ex) => comb.includes(ex))) continue;

      let score = isMoodArtist ? 55 : 35;
      if (rules.strongInclude.some((kw) => comb.includes(kw))) score += 45; // 80-100
      else if (rules.mediumInclude.some((kw) => comb.includes(kw))) score += 25; // 80 if moodArtist, else 60
      if (recentSet.has(t.id)) score -= 12; // Deprioritize recently played

      if (score >= 75) {
        seenIds.add(t.id);
        scored.push({
          track: {
            id: t.id,
            title: t.title,
            artist: art.name,
            thumbnail: `https://img.youtube.com/vi/${t.id}/mqdefault.jpg`,
            duration: t.duration,
          },
          score,
        });
      }
    }
  }

  scored.sort((a, b) => b.score - a.score);

  const collected: QueueTrack[] = [];
  const artistCounts = new Map<string, number>();

  for (const { track } of scored) {
    if (collected.some((c) => isDuplicateSong(c.title, track.title))) continue;
    const artKey = track.artist.toLowerCase();
    const count = artistCounts.get(artKey) || 0;
    if (count >= 3) continue; // Prevent one artist from dominating the mood pool
    artistCounts.set(artKey, count + 1);
    collected.push(track);
    if (collected.length >= 25) break;
  }

  return collected.slice(0, 25);
}

function aNameMatch(a: string, b: string): boolean {
  return a.toLowerCase().trim() === b.toLowerCase().trim();
}
