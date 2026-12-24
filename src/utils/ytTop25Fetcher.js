const WEEKLY_INDIA_CHART_ID = 'VLPL4fGSI1pDJn40WjZ6utkIuj2rNg-7iGsq'; // Top 100 Music Videos India (Weekly)
const DAILY_INDIA_CHART_ID = 'VLPL4fGSI1pDJn5oibdgJt8Hy0-dr2B7kSs2'; // Daily Top Music Videos - India
const WEEKLY_HINDI_CHART_ID = 'VLPL4fGSI1pDJn5RgLW0Sb_zECecWdH_4zOX'; // Top Weekly Videos Hindi
const WEEKLY_PUNJABI_CHART_ID = 'VLPL4fGSI1pDJn5JXkyIohg2RstsbL2SnRew'; // Top Weekly Videos Punjabi

const NON_HINDI_PUNJABI_SCRIPT_RE =
  /[\u0B80-\u0BFF\u0C00-\u0C7F\u0C80-\u0CFF\u0D00-\u0D7F\u0980-\u09FF\u0A80-\u0AFF\u0B00-\u0B7F]/;

const REGIONAL_BLOCK_KEYWORDS = [
  'tamil', 'telugu', 'malayalam', 'kannada', 'bhojpuri', 'marathi', 'bengali', 'odia', 'gujarati',
  'assamese', 'tollywood', 'kollywood', 'mollywood', 'sandalwood', 'pawan singh', 'khesari',
  'shilpi raj', 'neelkamal', 'pramod premi', 'arvind akela', 'sai abhyankkar', 'thaman s',
  'devi sri prasad', 'anirudh ravichander', 'dhodhi', 'bihari ke dum', 'rajaji', 'diviki',
  'veezha', 'basinga', 'balaalu', 'rathinamo', 'alaakaa'
];

function isRegionalNonHindiPunjabi(title, singers) {
  const combined = `${title || ''} ${singers || ''}`;
  if (NON_HINDI_PUNJABI_SCRIPT_RE.test(combined)) return true;
  const low = combined.toLowerCase();
  return REGIONAL_BLOCK_KEYWORDS.some((kw) => low.includes(kw));
}

function extractMovieAndTitle(rawTitle) {
  let title = rawTitle.trim();
  let movie = 'VybZ India Chart';

  const fromMatch = title.match(/\s*[[(]From\s+["'“]?([^"”)\]]+)["'”]?[\])]\s*/i);
  if (fromMatch) {
    movie = fromMatch[1].trim();
    title = title.replace(fromMatch[0], ' ').replace(/\s{2,}/g, ' ').trim();
  }

  return { title, movie };
}

function assignRankTag(rank) {
  if (rank === 1) return '🔥 #1 Trending India';
  if (rank <= 5) return '⚡ Top 5 India';
  if (rank <= 10) return '📈 Top 10 Trending';
  return '🎵 Trending India';
}

function normalizeTitleKey(title) {
  return (title || '')
    .toLowerCase()
    .replace(/\s*[([].*?[)\]]\s*/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

async function fetchChartPlaylist(browseId, maxCandidates = 50) {
  try {
    const res = await fetch('https://music.youtube.com/youtubei/v1/browse', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        'Accept-Language': 'en-IN,en;q=0.9',
      },
      body: JSON.stringify({
        context: {
          client: {
            clientName: 'WEB_REMIX',
            clientVersion: '1.20241101.01.00',
            hl: 'en',
            gl: 'IN',
          },
        },
        browseId,
      }),
    });

    if (!res.ok) return null;
    const data = await res.json();

    const twoCol =
      data?.contents?.twoColumnBrowseResultsRenderer?.secondaryContents?.sectionListRenderer
        ?.contents?.[0]?.musicPlaylistShelfRenderer?.contents || [];
    const oneCol =
      data?.contents?.singleColumnBrowseResultsRenderer?.tabs?.[0]?.tabRenderer?.content
        ?.sectionListRenderer?.contents?.[0]?.musicPlaylistShelfRenderer?.contents || [];
    const items = twoCol.length ? twoCol : oneCol;

    const results = [];
    const seenTitles = new Set();

    for (const item of items) {
      if (results.length >= maxCandidates) break;
      const r = item?.musicResponsiveListItemRenderer;
      if (!r) continue;

      const id = r.playlistItemData?.videoId;
      const cols = (r.flexColumns || []).map((c) =>
        (c?.musicResponsiveListItemFlexColumnRenderer?.text?.runs || [])
          .map((t) => t.text)
          .join('')
      );
      const fixed = (r.fixedColumns || []).map((c) =>
        (c?.musicResponsiveListItemFixedColumnRenderer?.text?.runs || [])
          .map((t) => t.text)
          .join('')
      );

      const rawTitle = cols[0] || '';
      const singers = cols[1] || 'VybZ India Hits';
      const duration = fixed[0] || '3:30';

      if (!id || id.length !== 11 || !rawTitle) continue;

      const lower = rawTitle.toLowerCase();
      if (
        lower.includes('glimpse') ||
        lower.includes('teaser') ||
        lower.includes('trailer') ||
        lower.includes('promo') ||
        lower.includes('8k video') ||
        lower.includes('jukebox')
      ) {
        continue;
      }

      if (isRegionalNonHindiPunjabi(rawTitle, singers)) {
        continue;
      }

      const { title, movie } = extractMovieAndTitle(rawTitle);
      const norm = normalizeTitleKey(title);
      if (!norm || seenTitles.has(norm)) continue;
      seenTitles.add(norm);

      results.push({
        id,
        title,
        movie,
        singers,
        duration,
        thumbnail: `https://img.youtube.com/vi/${id}/mqdefault.jpg`,
      });
    }

    return results.length >= 5 ? results : null;
  } catch {
    return null;
  }
}

/**
 * Verifies via YouTube oEmbed that a track is public, embeddable (not copyright/Error-101/150 blocked),
 * and has a valid thumbnail URL.
 */
async function isEmbeddableWithArtwork(videoId) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3500);
  try {
    const res = await fetch(
      `https://www.youtube.com/oembed?url=${encodeURIComponent(
        `https://www.youtube.com/watch?v=${videoId}`
      )}&format=json`,
      { signal: controller.signal }
    );
    if (!res.ok) return false;
    const data = await res.json();
    return Boolean(data && data.html && data.thumbnail_url);
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

async function filterPlayableTracks(candidates, limit = 25, maxBatch = 32) {
  if (!Array.isArray(candidates) || candidates.length === 0) return [];
  const batch = candidates.slice(0, Math.min(candidates.length, maxBatch));
  const checks = await Promise.allSettled(
    batch.map((track) => isEmbeddableWithArtwork(track.id))
  );
  const verified = [];
  for (let i = 0; i < batch.length; i++) {
    const ok = checks[i]?.status === 'fulfilled' && checks[i].value === true;
    if (ok) {
      verified.push(batch[i]);
      if (verified.length >= limit) break;
    }
  }
  return verified.map((t, idx) => ({
    ...t,
    rank: idx + 1,
    tag: assignRankTag(idx + 1),
  }));
}

function mergeUniqueTracks(...lists) {
  const seenIds = new Set();
  const seenTitles = new Set();
  const out = [];
  for (const list of lists) {
    if (!Array.isArray(list)) continue;
    for (const item of list) {
      const norm = normalizeTitleKey(item.title);
      if (seenIds.has(item.id) || seenTitles.has(norm)) continue;
      seenIds.add(item.id);
      seenTitles.add(norm);
      out.push(item);
    }
  }
  return out;
}

function buildNonOverlappingWeeklyPool(dailyRaw, hindiRaw, punjabiRaw, weeklyIndiaRaw) {
  const dailyIds = new Set((dailyRaw || []).slice(0, 30).map((t) => t.id));
  const dailyNormTitles = new Set(
    (dailyRaw || []).slice(0, 30).map((t) => normalizeTitleKey(t.title))
  );

  // Interleave Hindi & Punjabi so Top 25 Trending has balanced Bollywood + Punjabi hits
  const hindi = hindiRaw || [];
  const punjabi = punjabiRaw || [];
  const interleaved = [];
  const maxLen = Math.max(hindi.length, punjabi.length);
  for (let i = 0; i < maxLen; i++) {
    if (i < hindi.length) interleaved.push(hindi[i]);
    if (i < punjabi.length) interleaved.push(punjabi[i]);
  }

  const combined = mergeUniqueTracks(interleaved, weeklyIndiaRaw || []);
  return combined.filter((item) => {
    const norm = normalizeTitleKey(item.title);
    return !dailyIds.has(item.id) && !dailyNormTitles.has(norm);
  });
}

/**
 * Fetches live Hindi + Punjabi Daily Top 25 ("Today's Top Hits") and non-overlapping
 * Weekly Hindi+Punjabi Top 25 ("Top 25 Trending Hits"), verified via YouTube oEmbed.
 */
export async function fetchLiveIndiaTop25(mode = 'all') {
  if (mode === 'daily') {
    const [dailySettled, hindiSettled] = await Promise.allSettled([
      fetchChartPlaylist(DAILY_INDIA_CHART_ID, 40),
      fetchChartPlaylist(WEEKLY_HINDI_CHART_ID, 30),
    ]);
    const dailyRaw = dailySettled.status === 'fulfilled' ? dailySettled.value : null;
    const hindiRaw = hindiSettled.status === 'fulfilled' ? hindiSettled.value : null;
    const dailyPool = mergeUniqueTracks(dailyRaw, hindiRaw);
    if (dailyPool.length === 0) return null;

    const dailyResults = await filterPlayableTracks(dailyPool, 25, 34);
    if (dailyResults.length < 10) return null;
    return {
      dailyResults,
      source: 'VybZ Daily Hindi & Punjabi Chart (Embed Verified)',
      updatedAt: Date.now(),
    };
  }

  if (mode === 'weekly') {
    const [dailySettled, hindiSettled, punjabiSettled, weeklyIndiaSettled] = await Promise.allSettled([
      fetchChartPlaylist(DAILY_INDIA_CHART_ID, 35),
      fetchChartPlaylist(WEEKLY_HINDI_CHART_ID, 35),
      fetchChartPlaylist(WEEKLY_PUNJABI_CHART_ID, 30),
      fetchChartPlaylist(WEEKLY_INDIA_CHART_ID, 50),
    ]);

    const dailyRaw = dailySettled.status === 'fulfilled' ? dailySettled.value : null;
    const hindiRaw = hindiSettled.status === 'fulfilled' ? hindiSettled.value : null;
    const punjabiRaw = punjabiSettled.status === 'fulfilled' ? punjabiSettled.value : null;
    const weeklyIndiaRaw = weeklyIndiaSettled.status === 'fulfilled' ? weeklyIndiaSettled.value : null;
    if (!hindiRaw && !punjabiRaw && !weeklyIndiaRaw) return null;

    const uniqueCandidates = buildNonOverlappingWeeklyPool(dailyRaw, hindiRaw, punjabiRaw, weeklyIndiaRaw);
    let results = await filterPlayableTracks(uniqueCandidates, 25, 34);
    if (results.length < 10 && (hindiRaw || punjabiRaw)) {
      results = await filterPlayableTracks(mergeUniqueTracks(hindiRaw, punjabiRaw), 25, 34);
    }
    if (results.length < 10) return null;

    return {
      results,
      source: 'VybZ Weekly Hindi & Punjabi Chart (Embed Verified)',
      updatedAt: Date.now(),
    };
  }

  // Backward-compatible 'all' mode (keeps total subrequests <= 46 for older APK clients)
  const [dailySettled, hindiSettled, punjabiSettled] = await Promise.allSettled([
    fetchChartPlaylist(DAILY_INDIA_CHART_ID, 25),
    fetchChartPlaylist(WEEKLY_HINDI_CHART_ID, 25),
    fetchChartPlaylist(WEEKLY_PUNJABI_CHART_ID, 20),
  ]);
  const dailyRaw = dailySettled.status === 'fulfilled' ? dailySettled.value : null;
  const hindiRaw = hindiSettled.status === 'fulfilled' ? hindiSettled.value : null;
  const punjabiRaw = punjabiSettled.status === 'fulfilled' ? punjabiSettled.value : null;
  if (!dailyRaw && !hindiRaw && !punjabiRaw) return null;

  const dailyResults = await filterPlayableTracks(mergeUniqueTracks(dailyRaw, hindiRaw), 20, 21);
  const uniqueCandidates = buildNonOverlappingWeeklyPool(dailyResults, hindiRaw, punjabiRaw, null);
  let results = await filterPlayableTracks(uniqueCandidates, 20, 21);
  if (results.length < 10 && (hindiRaw || punjabiRaw)) {
    results = await filterPlayableTracks(mergeUniqueTracks(hindiRaw, punjabiRaw), 20, 21);
  }

  if (dailyResults.length < 10 && results.length < 10) return null;

  return {
    results: results.length >= 10 ? results : dailyResults,
    dailyResults: dailyResults.length >= 10 ? dailyResults : results,
    source: 'VybZ Hindi & Punjabi Charts (Embed Verified)',
    updatedAt: Date.now(),
  };
}
