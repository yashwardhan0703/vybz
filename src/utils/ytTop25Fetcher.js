const WEEKLY_INDIA_CHART_ID = 'VLPL4fGSI1pDJn40WjZ6utkIuj2rNg-7iGsq'; // Top 100 Music Videos India (Weekly)
const DAILY_INDIA_CHART_ID = 'VLPL4fGSI1pDJn5oibdgJt8Hy0-dr2B7kSs2'; // Daily Top Music Videos - India
const WEEKLY_HINDI_CHART_ID = 'VLPL4fGSI1pDJn5RgLW0Sb_zECecWdH_4zOX'; // Top Weekly Videos Hindi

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

    return results.length >= 10 ? results : null;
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

async function filterPlayableTracks(candidates, limit = 25) {
  if (!Array.isArray(candidates) || candidates.length === 0) return [];
  const batch = candidates.slice(0, Math.min(candidates.length, 42));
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

/**
 * Fetches live Daily Top 25 ("Today's Top Hits") and non-overlapping Weekly Top 25 ("Top 25 Trending Hits"),
 * filtering out copyright/embed-blocked tracks via YouTube oEmbed.
 */
export async function fetchLiveIndiaTop25() {
  const [dailySettled, weeklySettled, hindiSettled] = await Promise.allSettled([
    fetchChartPlaylist(DAILY_INDIA_CHART_ID, 40),
    fetchChartPlaylist(WEEKLY_INDIA_CHART_ID, 70),
    fetchChartPlaylist(WEEKLY_HINDI_CHART_ID, 40),
  ]);

  const dailyRaw = dailySettled.status === 'fulfilled' ? dailySettled.value : null;
  const weeklyRaw = weeklySettled.status === 'fulfilled' ? weeklySettled.value : null;
  const hindiRaw = hindiSettled.status === 'fulfilled' ? hindiSettled.value : null;

  if (!dailyRaw && !weeklyRaw && !hindiRaw) return null;

  // 1. Verify Daily Top 25 ("Today's Top Hits")
  const dailySource = dailyRaw || weeklyRaw || hindiRaw;
  const dailyResults = await filterPlayableTracks(dailySource, 25);

  const dailyIds = new Set(dailyResults.map((t) => t.id));
  const dailyNormTitles = new Set(dailyResults.map((t) => normalizeTitleKey(t.title)));

  // 2. Build non-overlapping Weekly/Hindi candidates for "Top 25 Trending Hits" (0% overlap)
  const weeklyPool = [...(weeklyRaw || []), ...(hindiRaw || [])];
  const seenPoolIds = new Set();
  const seenPoolTitles = new Set();
  const uniqueWeeklyCandidates = [];

  for (const item of weeklyPool) {
    const norm = normalizeTitleKey(item.title);
    if (
      dailyIds.has(item.id) ||
      dailyNormTitles.has(norm) ||
      seenPoolIds.has(item.id) ||
      seenPoolTitles.has(norm)
    ) {
      continue;
    }
    seenPoolIds.add(item.id);
    seenPoolTitles.add(norm);
    uniqueWeeklyCandidates.push(item);
  }

  let weeklyResults = await filterPlayableTracks(uniqueWeeklyCandidates, 25);
  if (weeklyResults.length < 10 && weeklyRaw) {
    weeklyResults = await filterPlayableTracks(weeklyRaw, 25);
  }

  if (dailyResults.length < 10 && weeklyResults.length < 10) return null;

  return {
    results: weeklyResults.length >= 10 ? weeklyResults : dailyResults,
    dailyResults: dailyResults.length >= 10 ? dailyResults : weeklyResults,
    source: 'VybZ India Charts (Embed Verified)',
    updatedAt: Date.now(),
  };
}
