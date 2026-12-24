import { fetchLiveIndiaTop25 } from './src/utils/ytTop25Fetcher.js';
import { ARTISTS_CATALOG } from './src/data/artistsData.ts';
import { THEMES } from './src/data/worlds.ts';
import { TOP_25_TRENDING_INDIAN } from './src/data/trendingSongs.ts';

const SLUG_TO_WORLD_ID = {
  'sufi-sukoon': 'sufi_ghazal',
  'sufi-ghazal': 'sufi_ghazal',
  'sufi_ghazal': 'sufi_ghazal',
  'chai-tapri': 'chai_tapri',
  'chai_tapri': 'chai_tapri',
  'deluxe-salon': 'deluxe_salon',
  'deluxe_salon': 'deluxe_salon',
  'monsoon-baarish': 'monsoon_barish',
  'monsoon-barish': 'monsoon_barish',
  'monsoon_barish': 'monsoon_barish',
  'monsoon_baarish': 'monsoon_barish',
  'highway-dhaba': 'highway_dhaba',
  'highway_dhaba': 'highway_dhaba',
  'corporate-majdoor': 'corporate_majdoor',
  'corporate_majdoor': 'corporate_majdoor',
  'corporate-chill': 'corporate_majdoor',
  'corporate_chill': 'corporate_majdoor',
  'bartan-time': 'bartan_time',
  'bartan_time': 'bartan_time',
  'alfaaz-ehsaas': 'alfaaz_ehsaas',
  'alfaaz_ehsaas': 'alfaaz_ehsaas',
  'hostel-ki-raat': 'hostel_ki_raat',
  'hostel_ki_raat': 'hostel_ki_raat',
  'train-ki-khidki': 'train_ki_khidki',
  'train_ki_khidki': 'train_ki_khidki',
};

const WORLD_ID_TO_SLUG = {
  sufi_ghazal: 'sufi-sukoon',
  chai_tapri: 'chai-tapri',
  deluxe_salon: 'deluxe-salon',
  monsoon_barish: 'monsoon-baarish',
  highway_dhaba: 'highway-dhaba',
  corporate_majdoor: 'corporate-majdoor',
  bartan_time: 'bartan-time',
  alfaaz_ehsaas: 'alfaaz-ehsaas',
  hostel_ki_raat: 'hostel-ki-raat',
  train_ki_khidki: 'train-ki-khidki',
};

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function parseDurationSeconds(dur) {
  if (!dur || typeof dur !== 'string') return 240;
  const parts = dur.trim().split(':').map((n) => parseInt(n, 10));
  if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
    return parts[0] * 60 + parts[1];
  }
  return 240;
}

function toIsoDuration(dur) {
  const totalSec = parseDurationSeconds(dur);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `PT${mins}M${secs}S`;
}

function getArtistSeoData(artist) {
  const tracks = artist.topTracks || [];
  const albumSet = new Set();
  let totalSec = 0;
  for (const t of tracks) {
    if (t.album && t.album.trim()) albumSet.add(t.album.trim());
    totalSec += parseDurationSeconds(t.duration);
  }
  const uniqueAlbums = Array.from(albumSet);
  const totalMinutes = Math.max(1, Math.round(totalSec / 60));
  const top3Titles = tracks.slice(0, 3).map((t) => t.title);
  const top5Titles = tracks.slice(0, 5).map((t) => t.title);

  const nameLower = artist.name.toLowerCase();
  const featuredStations = THEMES.filter((w) =>
    (w.tracks || []).some((t) => (t.artist || '').toLowerCase().includes(nameLower))
  ).map((w) => ({
    id: w.id,
    name: w.name,
    slug: WORLD_ID_TO_SLUG[w.id] || w.id.replace(/_/g, '-'),
  }));

  return { uniqueAlbums, totalMinutes, top3Titles, top5Titles, featuredStations };
}

function getRouteBodyHtml(canonicalPath, meta) {
  const clean = canonicalPath.replace(/\/+$/, '') || '/';
  if (clean === '/' || clean === '/index.html') return null;

  if (clean.startsWith('/artist/')) {
    const artId = clean.replace('/artist/', '').trim();
    const artist = ARTISTS_CATALOG.find((a) => a.id === artId);
    if (!artist) return null;

    const { uniqueAlbums, totalMinutes, top3Titles, featuredStations } = getArtistSeoData(artist);
    const albumPreview = uniqueAlbums.slice(0, 4).map(escapeHtml).join(', ');
    const top3Preview = top3Titles.map(escapeHtml).join(', ');

    const tracksHtml = artist.topTracks
      .map((t, i) => {
        const albumInfo = t.album ? ` — <span>${escapeHtml(t.album)}</span>` : '';
        const durInfo = t.duration ? ` <small>(${escapeHtml(t.duration)})</small>` : '';
        return `<li>${i + 1}. <strong>${escapeHtml(t.title)}</strong>${albumInfo}${durInfo}</li>`;
      })
      .join('\n');

    const stationLinks = featuredStations
      .map((s) => `<a href="/vibes/${escapeHtml(s.slug)}">${escapeHtml(s.name)}</a>`)
      .join(' • ');

    const idx = ARTISTS_CATALOG.findIndex((a) => a.id === artId);
    const related = [];
    for (let offset = 1; offset <= 6; offset++) {
      const nextArtist = ARTISTS_CATALOG[(idx + offset) % ARTISTS_CATALOG.length];
      if (nextArtist) {
        related.push(`<a href="/artist/${escapeHtml(nextArtist.id)}">${escapeHtml(nextArtist.name)}</a>`);
      }
    }

    return `<main id="seo-main-body">
      <article>
        <section style="margin-bottom:24px;">
          <h2>${escapeHtml(artist.name)} — ${escapeHtml(artist.tagline)}</h2>
          <p>Stream ${artist.topTracks.length} handpicked ${escapeHtml(artist.name)} hit songs (~${totalMinutes} minutes of uninterrupted audio)${uniqueAlbums.length > 0 ? ` across ${uniqueAlbums.length} iconic soundtracks including ${albumPreview}` : ''}. Featuring chart-toppers like ${top3Preview} — 100% ad-free with synchronized lyrics and zero login on VybZ Music.</p>
          <p>Looking for ${escapeHtml(artist.name)} evergreen hits, romantic Bollywood classics, or ad-free Hindi songs online? Play the complete ${escapeHtml(artist.name)} playlist seamlessly on Web &amp; Android.</p>
        </section>
        <section style="margin-bottom:24px;">
          <h2>Top ${artist.topTracks.length} Verified Hits by ${escapeHtml(artist.name)} (${totalMinutes} Mins)</h2>
          <ol>${tracksHtml}</ol>
        </section>
        <nav aria-label="More Indian Artists and Stations">
          ${stationLinks ? `<p><strong>Also featured in VybZ Vibe Stations:</strong> ${stationLinks}</p>` : ''}
          <h3>Explore Similar Indian Artists</h3>
          <p>${related.join(' • ')}</p>
          <p><a href="/artists">Browse All 50 Indian Artists</a> • <a href="/vibes">24/7 Hindi Vibe Radio</a> • <a href="/top-25">Daily Top 25 India Chart</a></p>
        </nav>
      </article>
    </main>`;
  }

  if (clean.startsWith('/vibes/') || clean.startsWith('/vibe/')) {
    const slug = clean.split('/')[2];
    const worldId = SLUG_TO_WORLD_ID[slug];
    const world = THEMES.find((w) => w.id === worldId);
    if (!world) return null;

    const tracksHtml = world.tracks
      .map((t, i) => `<li>${i + 1}. <strong>${escapeHtml(t.title)}</strong> — ${escapeHtml(t.artist)}</li>`)
      .join('\n');

    const quotesHtml = (world.quotes || [])
      .map((q) => `<li><strong>${escapeHtml(q.sub)}:</strong> ${escapeHtml(q.title)}</li>`)
      .join(' ');

    const otherStations = THEMES.filter((w) => w.id !== world.id)
      .map((w) => `<a href="/vibes/${WORLD_ID_TO_SLUG[w.id] || w.id}">${escapeHtml(w.name)}</a>`)
      .join(' • ');

    return `<main id="seo-main-body">
      <article>
        <section style="margin-bottom:24px;">
          <h2>${escapeHtml(world.name)} (${escapeHtml(world.nameHindi)}) — ${escapeHtml(world.subtitle)}</h2>
          <p>${escapeHtml(world.subQuote || meta.description)}</p>
          <ul>${quotesHtml}</ul>
        </section>
        <section style="margin-bottom:24px;">
          <h2>Full ${world.tracks.length}-Track Station Playlist — ${escapeHtml(world.name)}</h2>
          <ol>${tracksHtml}</ol>
        </section>
        <nav aria-label="Other Ambient Vibe Radio Stations">
          <h3>Switch Ambient Vibe Radio Station</h3>
          <p>${otherStations}</p>
          <p><a href="/top-25">Daily Top 25 India</a> • <a href="/artists">50 Indian Artists</a> • <a href="/download">Download Android APK</a></p>
        </nav>
      </article>
    </main>`;
  }

  if (clean === '/vibes' || clean === '/vibe') {
    const stationsHtml = THEMES.map((w) => {
      const slug = WORLD_ID_TO_SLUG[w.id] || w.id.replace(/_/g, '-');
      const preview = w.tracks.slice(0, 4).map((t) => `${t.title} (${t.artist})`).join(', ');
      return `<section style="margin-bottom:16px;">
        <h2><a href="/vibes/${slug}">${escapeHtml(w.name)} (${escapeHtml(w.nameHindi)})</a> — ${escapeHtml(w.subtitle)}</h2>
        <p>${escapeHtml(w.subQuote || '')} Includes ${w.tracks.length} songs: ${escapeHtml(preview)}.</p>
      </section>`;
    }).join('\n');

    return `<main id="seo-main-body">
      <article>
        ${stationsHtml}
        <nav><p><a href="/top-25">Daily Top 25 India</a> • <a href="/artists">50 Indian Artists</a> • <a href="/download">Download Android APK</a></p></nav>
      </article>
    </main>`;
  }

  if (clean === '/artists') {
    const artistsHtml = ARTISTS_CATALOG.map((a) => {
      const top3 = a.topTracks.slice(0, 3).map((t) => t.title).join(', ');
      return `<li><a href="/artist/${escapeHtml(a.id)}"><strong>${escapeHtml(a.name)}</strong></a> — ${escapeHtml(a.tagline)}. Top hits: ${escapeHtml(top3)}</li>`;
    }).join('\n');

    return `<main id="seo-main-body">
      <article>
        <h2>All ${ARTISTS_CATALOG.length} Curated Bollywood, Punjabi, Sufi &amp; Indie Artists</h2>
        <p>Select any artist below to stream 20 handpicked verified hit songs completely ad-free without login.</p>
        <ul>${artistsHtml}</ul>
      </article>
    </main>`;
  }

  if (clean.startsWith('/moods/')) {
    const slug = (clean.split('/')[2] || '').toLowerCase();
    const MOOD_SSR = {
      romance: { name: 'Romantic Bollywood Songs', desc: 'Melodic Hindi & Bollywood love songs — stream ad-free without login on VybZ Music.' },
      heartbreak: { name: 'Heartbreak & Sad Hindi Songs', desc: 'Soulful Bollywood heartbreak & emotional sad songs — zero party interruptions.' },
      lofi: { name: 'Hindi Lo-Fi & Chill', desc: 'Soft acoustic, indie sukoon & late-night Hindi Lo-Fi beats online free.' },
      'long-drive': { name: 'Long Drive & Safar Hindi Songs', desc: 'Highway road trip & feel-good Bollywood safar tracks — 100% ad-free.' },
      ghazal: { name: 'Ghazal & Mehfil Classics', desc: 'Jagjit Singh, Pankaj Udhas & timeless soulful ghazals online free.' },
      party: { name: 'Bollywood Party & Desi Beats', desc: 'High-energy Bollywood dance, club hits & Punjabi party bangers.' },
      attitude: { name: 'Punjabi Swag & Attitude Mix', desc: 'Sidhu Moose Wala, Karan Aujla, Shubh & high-energy gym tracks.' },
      '90s': { name: 'Best of 90s Bollywood Classics', desc: 'Kumar Sanu, Udit Narayan, Alka Yagnik & golden 90s cassette hits.' },
      sufi: { name: 'Sufi & Roohani Soul', desc: 'Nusrat Fateh Ali Khan, Rahat, A.R. Rahman & spiritual Sufi qawwalis.' },
      bhakti: { name: 'Bhakti & Bhajan', desc: 'Hanuman Chalisa, Shiv Tandav, morning aartis & devotional bhajans ad-free.' },
    }[slug];
    if (MOOD_SSR) {
      const moodLinks = [
        'romance', 'heartbreak', 'lofi', 'long-drive', 'ghazal', 'party', 'attitude', '90s', 'sufi', 'bhakti'
      ].map((s) => `<a href="/moods/${s}">${escapeHtml(s.replace('-', ' ').toUpperCase())}</a>`).join(' • ');
      const artistLinks = ARTISTS_CATALOG.slice(0, 15)
        .map((a) => `<a href="/artist/${escapeHtml(a.id)}">${escapeHtml(a.name)}</a>`)
        .join(' • ');
      return `<main id="seo-main-body">
        <article>
          <h2>${escapeHtml(MOOD_SSR.name)} — Ad-Free Indian Mood Radio</h2>
          <p>${escapeHtml(MOOD_SSR.desc)}</p>
          <p>Explore more moods: ${moodLinks}</p>
          <p>Featured artists: ${artistLinks}</p>
          <nav aria-label="Explore VybZ"><p><a href="/">Discover Home</a> • <a href="/top-25">Top 25 Hits</a> • <a href="/vibes">10 Vibe Stations</a> • <a href="/artists">50 Indian Artists</a></p></nav>
        </article>
      </main>`;
    }
  }

  if (clean === '/moods') {
    const moodItems = [
      { slug: 'romance', title: 'Romantic Bollywood Songs', desc: 'Melodic Hindi & Bollywood love songs.' },
      { slug: 'heartbreak', title: 'Heartbreak & Sad Hindi Songs', desc: 'Soulful emotional breakup songs.' },
      { slug: 'lofi', title: 'Hindi Lo-Fi & Chill', desc: 'Soft acoustic, indie sukoon & chill beats.' },
      { slug: 'long-drive', title: 'Long Drive & Safar Songs', desc: 'Highway road trip Bollywood tracks.' },
      { slug: 'ghazal', title: 'Ghazal & Mehfil Classics', desc: 'Jagjit Singh, Pankaj Udhas & timeless ghazals.' },
      { slug: 'party', title: 'Bollywood Party & Desi Beats', desc: 'High-energy dance & club bangers.' },
      { slug: 'attitude', title: 'Punjabi Swag & Attitude Mix', desc: 'Sidhu Moose Wala, Karan Aujla & workout hits.' },
      { slug: '90s', title: 'Best of 90s Bollywood Classics', desc: 'Kumar Sanu, Udit Narayan & Alka Yagnik classics.' },
      { slug: 'sufi', title: 'Sufi & Roohani Soul', desc: 'Nusrat, Rahat, A.R. Rahman & spiritual qawwalis.' },
      { slug: 'bhakti', title: 'Bhakti & Bhajan', desc: 'Hanuman Chalisa, Shiv Tandav & morning aartis.' },
    ].map((m) => `<li><a href="/moods/${m.slug}"><strong>${m.title}</strong></a> — ${m.desc}</li>`).join('\n');
    return `<main id="seo-main-body">
      <article>
        <h2>Explore All 10 Indian Music Moods on VybZ Music</h2>
        <p>Pick your mood and stream curated Hindi, Bollywood, Punjabi, and Sufi mixes 100% ad-free without login.</p>
        <ul>${moodItems}</ul>
        <nav aria-label="Explore VybZ"><p><a href="/">Discover Home</a> • <a href="/vibes">10 Vibe Stations</a> • <a href="/top-25">Top 25 Hits</a> • <a href="/artists">50 Indian Artists</a></p></nav>
      </article>
    </main>`;
  }

  if (clean === '/top-25' || clean === '/top25') {
    const top25Html = TOP_25_TRENDING_INDIAN.map((t) => {
      const movieStr = t.movie ? ` (${escapeHtml(t.movie)})` : '';
      const durStr = t.duration ? ` <small>(${escapeHtml(t.duration)})</small>` : '';
      return `<li>#${t.rank}. <strong>${escapeHtml(t.title)}</strong>${movieStr} — ${escapeHtml(t.singers)}${durStr}</li>`;
    }).join('\n');

    return `<main id="seo-main-body">
      <article>
        <section style="margin-bottom:24px;">
          <h2>Daily Top 25 Trending Indian Songs Chart (Bollywood, Punjabi &amp; Pop)</h2>
          <p>Explore India's daily updated Top 25 trending music chart on VybZ Music. Stream viral Hindi movie soundtracks, Punjabi anthems, and Indian Indie hits completely ad-free without login or subscription fees, complete with real-time synchronized lyrics.</p>
        </section>
        <section style="margin-bottom:24px;">
          <h2>Top 25 India Chart Tracklist</h2>
          <ol>${top25Html}</ol>
        </section>
        <nav aria-label="Explore More VybZ Sections">
          <p><a href="/vibes">10 Ambient Vibe Radio Stations</a> • <a href="/artists">50 Popular Indian Artists</a> • <a href="/download">Get VybZ Android APK</a> • <a href="/">Discover Home</a></p>
        </nav>
      </article>
    </main>`;
  }

  if (clean === '/download' || clean === '/app') {
    return `<main id="seo-main-body">
      <article>
        <section style="margin-bottom:24px;">
          <h2>Download VybZ Music Android APK (v3.5.2 • 10.2 MB)</h2>
          <p>Install the official ad-free VybZ Music Android application built for smooth background audio playback even when your screen is locked. Enjoy zero audio ads, zero login walls, Bluetooth &amp; lock-screen media controls, synchronized lyrics, and instant access to 10 nostalgic Indian ambient radio stations plus 50 artist discographies.</p>
        </section>
        <section style="margin-bottom:24px;">
          <h2>Key Features of VybZ Music Android &amp; PWA App</h2>
          <ul>
            <li><strong>100% Ad-Free Audio Streaming:</strong> Listen continuously without pre-roll or mid-roll commercial interruptions across Hindi, Bollywood, 90s retro, Sufi, and Punjabi playlists.</li>
            <li><strong>Background &amp; Lock-Screen Play:</strong> Native Android Foreground MediaService keeps your music playing smoothly while multitasking or with the screen turned off.</li>
            <li><strong>Compact 10.2 MB Footprint:</strong> Fast download, offline-cached station artwork, smart lyrics sync, and lightweight battery usage.</li>
            <li><strong>iPhone, Mac &amp; Windows PWA:</strong> On iOS Safari or desktop Chrome, use Add to Home Screen or Install App for a standalone app-like player experience.</li>
          </ul>
        </section>
        <nav><p><a href="/vybz.apk">Direct APK Info</a> • <a href="/faq">Installation FAQ &amp; Guide</a> • <a href="/vibes">Browse 10 Vibe Stations</a> • <a href="/artists">Browse 50 Indian Artists</a> • <a href="/top-25">Top 25 India Chart</a></p></nav>
      </article>
    </main>`;
  }

  if (clean === '/about') {
    return `<main id="seo-main-body">
      <article>
        <section style="margin-bottom:24px;">
          <h2>Our Story — Crafted for Real Indian Music Moments</h2>
          <p>VybZ Music was created around a simple belief: listening to Hindi, Bollywood, Sufi, Ghazal, and Punjabi music should feel warm, personal, and uninterrupted — just like sipping garam kulhad chai at an evening roadside tapri, riding in a sleeper-coach train by the window, or jamming in a hostel room at 2 AM.</p>
          <p>Instead of pushing algorithmic clutter, forced sign-ups, or loud commercial ads between emotional songs, VybZ Music organizes music into 10 immersive ambient Indian mood stations, a live Daily Top 25 India chart, and curated 20-track discographies across 50 legendary singers and composers.</p>
        </section>
        <section style="margin-bottom:24px;">
          <h2>What Makes VybZ Music Different</h2>
          <ul>
            <li><strong>10 Nostalgic Desi Radio Worlds:</strong> From Chai Tapri and Deluxe 90s Salon to Monsoon Baarish, Hostel Ki Raat, Train Ki Khidki, Corporate Majdoor Lo-Fi, and Sufi &amp; Sukoon.</li>
            <li><strong>Instant Access Without Login:</strong> Open the web player or Android APK and press play in seconds — playlists and liked tracks stay safely on your own device.</li>
            <li><strong>Synchronized Lyrics &amp; Custom Mixes:</strong> Sing along with synced LRC lyrics and build shareable personal mixes.</li>
          </ul>
        </section>
        <nav><p><a href="/vibes">Explore 10 Vibe Stations</a> • <a href="/artists">Browse 50 Artists</a> • <a href="/top-25">Top 25 Chart</a> • <a href="/faq">FAQ</a> • <a href="/download">Android APK</a></p></nav>
      </article>
    </main>`;
  }

  if (clean === '/faq') {
    return `<main id="seo-main-body">
      <article>
        <section style="margin-bottom:24px;">
          <h2>Frequently Asked Questions &amp; Supported Devices — VybZ Music</h2>
          <p>Find quick answers about streaming Bollywood, Hindi, Punjabi, Sufi, and 90s retro songs free on VybZ Music across Android phones, iPhones, and desktop browsers.</p>
          <dl>
            <dt><strong>1. Is VybZ Music 100% free and ad-free?</strong></dt>
            <dd>Yes. Every ambient vibe radio station, Daily Top 25 India chart hit, and all 50 artist discographies stream completely free with zero pre-roll or mid-roll ads and no mandatory account login.</dd>
            <dt><strong>2. How do I listen with my phone screen turned off?</strong></dt>
            <dd>Android users can install the official VybZ Music APK (v3.5.2, 10.2 MB) from the Download page for native Android background playback, lock-screen controls, and Bluetooth headset support.</dd>
            <dt><strong>3. Can I use VybZ Music on iPhone (iOS), Mac, or Windows PC?</strong></dt>
            <dd>Yes. Open vybzmusic.online in Apple Safari or Google Chrome and choose Add to Home Screen or Install App to run VybZ Music as a full-screen Progressive Web App (PWA).</dd>
            <dt><strong>4. Where are my Liked Songs and Custom Playlists stored?</strong></dt>
            <dd>Your liked tracks, listening history, and custom playlists are saved locally inside your browser or app storage on your own device — we never require cloud sign-ups or sell your data.</dd>
            <dt><strong>5. How does VybZ Music play tracks and show lyrics?</strong></dt>
            <dd>All audio streams through the official YouTube IFrame API, paired with clean metadata and optional time-synced lyrics lookup.</dd>
          </dl>
        </section>
        <nav><p><a href="/download">Download Android APK</a> • <a href="/vibes">10 Vibe Stations</a> • <a href="/artists">50 Indian Artists</a> • <a href="/about">About VybZ Music</a></p></nav>
      </article>
    </main>`;
  }

  if (clean === '/privacy') {
    return `<main id="seo-main-body">
      <article>
        <section style="margin-bottom:24px;">
          <h2>Privacy Policy — VybZ Music Platform Transparency</h2>
          <p>Your privacy matters on VybZ Music. We built VybZ Music as a login-free Indian music streaming platform so you can listen to Bollywood, 90s classics, Sufi, and Punjabi music without submitting phone numbers, email addresses, or personal profiles.</p>
          <h3>1. Local-First Data Storage</h3>
          <p>Your liked songs, custom playlists, playback progress, selected ambient station, and recent listening history are stored locally on your own device via browser localStorage. We do not maintain user tracking databases or sell user listening profiles to third-party advertisers.</p>
          <h3>2. Embedded Media &amp; Analytics</h3>
          <p>Audio/video playback relies on the official YouTube IFrame Player API, which operates under Google and YouTube privacy policies when streaming media embeds. Basic aggregate site traffic metrics may be collected to monitor uptime and page performance.</p>
          <h3>3. Your Control &amp; Contact</h3>
          <p>You can clear all stored playlists, liked songs, and preferences at any time by clearing your browser site data for vybzmusic.online. For privacy questions, write to vybzmusic7@gmail.com.</p>
        </section>
        <nav><p><a href="/">Home</a> • <a href="/about">About</a> • <a href="/faq">FAQ</a> • <a href="/terms">Terms of Service</a> • <a href="/dmca">DMCA &amp; Disclaimer</a></p></nav>
      </article>
    </main>`;
  }

  if (clean === '/terms') {
    return `<main id="seo-main-body">
      <article>
        <section style="margin-bottom:24px;">
          <h2>Terms of Service — VybZ Music Player Guidelines</h2>
          <p>Welcome to VybZ Music (vybzmusic.online). By accessing or using our web player, Progressive Web App (PWA), or Android APK, you agree to these personal, non-commercial platform usage terms.</p>
          <h3>1. Personal Non-Commercial Streaming</h3>
          <p>VybZ Music is provided free of charge for personal music discovery, mood radio playback, and entertainment. You may not redistribute streams commercially, scrape bulk metadata aggressively, or misrepresent the platform.</p>
          <h3>2. Third-Party Media Compliance</h3>
          <p>All playable audio tracks and thumbnails are embedded via the official YouTube IFrame Player API and remain subject to YouTube's Terms of Service. VybZ Music does not host copyrighted MP3/MP4 files on its own servers and does not offer unauthorized media file downloads.</p>
          <h3>3. Availability &amp; Updates</h3>
          <p>Curated station playlists, Daily Top 25 charts, and artist discographies are updated periodically to keep tracks playable. We reserve the right to update features or content availability to preserve platform stability and compliance.</p>
        </section>
        <nav><p><a href="/">Home</a> • <a href="/about">About</a> • <a href="/faq">FAQ</a> • <a href="/privacy">Privacy Policy</a> • <a href="/dmca">DMCA &amp; Disclaimer</a></p></nav>
      </article>
    </main>`;
  }

  if (clean === '/dmca' || clean === '/disclaimer') {
    return `<main id="seo-main-body">
      <article>
        <section style="margin-bottom:24px;">
          <h2>DMCA Notice &amp; Content Attribution Disclaimer — VybZ Music</h2>
          <p>VybZ Music respects the intellectual property rights of artists, music labels, composers, and lyricists across India and worldwide. This platform acts strictly as a discovery and ambient curation interface built on top of publicly embeddable official media streams.</p>
          <h3>1. No Hosted Audio Files</h3>
          <p>VybZ Music does not host, upload, store, or distribute copyrighted audio or video files on its origin servers. All playback runs directly from YouTube through the official YouTube IFrame API, ensuring views, rights controls, and regional availability remain governed by the original copyright owners on YouTube.</p>
          <h3>2. Takedown &amp; Attribution Requests</h3>
          <p>If you are a copyright owner or authorized representative and wish to request removal or modification of any curated embed reference, playlist entry, or metadata displayed on vybzmusic.online, please send the exact URL, track title, and proof of ownership to <strong>vybzmusic7@gmail.com</strong>. Valid DMCA notices are reviewed and acted upon promptly.</p>
        </section>
        <nav><p><a href="/">Home</a> • <a href="/about">About</a> • <a href="/faq">FAQ</a> • <a href="/privacy">Privacy Policy</a> • <a href="/terms">Terms of Service</a></p></nav>
      </article>
    </main>`;
  }

  return null;
}

function getRouteMetadata(pathname) {
  const clean = pathname.replace(/\/+$/, '') || '/';

  if (clean === '/' || clean === '/index.html') {
    return {
      title: 'VybZ Music – Free Music App Without Ads | Chai Tapri & Desi Vibe Radio',
      description: "Step into India's most nostalgic free music app without ads — tune into Garam Chai Tapri retro classics, Deluxe 90s Salon cassette hits, Hostel Ki Raat 2 AM Maggi jams, and Train Ki Khidki safar melodies, plus Top 25 hits & 50+ artists online without login.",
    };
  }

  if (clean === '/top-25' || clean === '/top25') {
    return {
      title: 'Top 25 Trending Indian Songs Today – Listen Free Without Ads | VybZ Music',
      description: "Listen to today's official Daily Top 25 Trending Indian songs across Bollywood, Punjabi, and Pop online free without login or ads.",
    };
  }

  if (clean === '/vibes' || clean === '/vibe') {
    return {
      title: '24/7 Hindi Online Radio – 90s Bollywood, Lo-Fi & Sufi Stations | VybZ Music',
      description: 'Listen to 10 curated Indian ambient vibe radio stations online free without login: Chai Tapri, Deluxe 90s Salon, Corporate Majdoor Hindi Lo-Fi, Sufi Sukoon, Monsoon Baarish & more.',
    };
  }

  const vibeMap = {
    'chai-tapri': {
      title: 'Chai Tapri Radio – Garam Kulhad Chai & Purane Retro Gaane | VybZ Music',
      desc: 'Garam kulhad chai, shaam ki tapri aur Kishore-Rafi ke purane retro gaane — listen to timeless 70s, 80s & 90s Hindi acoustic classics ad-free without login on VybZ Music.',
    },
    'chai_tapri': {
      title: 'Chai Tapri Radio – Garam Kulhad Chai & Purane Retro Gaane | VybZ Music',
      desc: 'Garam kulhad chai, shaam ki tapri aur Kishore-Rafi ke purane retro gaane — listen to timeless 70s, 80s & 90s Hindi acoustic classics ad-free without login on VybZ Music.',
    },
    'sufi-sukoon': {
      title: 'Sufi & Sukoon Radio – Roohani Ghazal & Qawwali Hits | VybZ Music',
      desc: 'Roohani shaam aur dil ko chhoo jaane wali ghazal-qawwali — stream Nusrat Fateh Ali Khan, Rahat Fateh Ali Khan & Jagjit Singh Sufi hits online free without ads.',
    },
    'sufi-ghazal': {
      title: 'Sufi & Sukoon Radio – Roohani Ghazal & Qawwali Hits | VybZ Music',
      desc: 'Roohani shaam aur dil ko chhoo jaane wali ghazal-qawwali — stream Nusrat Fateh Ali Khan, Rahat Fateh Ali Khan & Jagjit Singh Sufi hits online free without ads.',
    },
    'sufi_ghazal': {
      title: 'Sufi & Sukoon Radio – Roohani Ghazal & Qawwali Hits | VybZ Music',
      desc: 'Roohani shaam aur dil ko chhoo jaane wali ghazal-qawwali — stream Nusrat Fateh Ali Khan, Rahat Fateh Ali Khan & Jagjit Singh Sufi hits online free without ads.',
    },
    'deluxe-salon': {
      title: 'Deluxe 90s Salon Radio – Cutting, Champi & 90s Cassette Bollywood | VybZ Music',
      desc: 'Naai ki dukaan wala classic cassette era — Kumar Sanu, Udit Narayan & Alka Yagnik ke best 90s & 2000s romantic Bollywood songs for cutting, shaving & Sunday champi vibes.',
    },
    'deluxe_salon': {
      title: 'Deluxe 90s Salon Radio – Cutting, Champi & 90s Cassette Bollywood | VybZ Music',
      desc: 'Naai ki dukaan wala classic cassette era — Kumar Sanu, Udit Narayan & Alka Yagnik ke best 90s & 2000s romantic Bollywood songs for cutting, shaving & Sunday champi vibes.',
    },
    'monsoon-baarish': {
      title: 'Monsoon Baarish Radio – Rimjhim Rain & Romantic Bollywood Hits | VybZ Music',
      desc: 'Rimjhim baarish, garam pakode aur soulful romantic Bollywood rain songs — listen to monsoon Hindi hits and baarish gaane online free without login or ads.',
    },
    'monsoon-barish': {
      title: 'Monsoon Baarish Radio – Rimjhim Rain & Romantic Bollywood Hits | VybZ Music',
      desc: 'Rimjhim baarish, garam pakode aur soulful romantic Bollywood rain songs — listen to monsoon Hindi hits and baarish gaane online free without login or ads.',
    },
    'monsoon_barish': {
      title: 'Monsoon Baarish Radio – Rimjhim Rain & Romantic Bollywood Hits | VybZ Music',
      desc: 'Rimjhim baarish, garam pakode aur soulful romantic Bollywood rain songs — listen to monsoon Hindi hits and baarish gaane online free without login or ads.',
    },
    'monsoon_baarish': {
      title: 'Monsoon Baarish Radio – Rimjhim Rain & Romantic Bollywood Hits | VybZ Music',
      desc: 'Rimjhim baarish, garam pakode aur soulful romantic Bollywood rain songs — listen to monsoon Hindi hits and baarish gaane online free without login or ads.',
    },
    'highway-dhaba': {
      title: 'Late Night Highway Dhaba Radio – Punjabi & Long Drive Hits | VybZ Music',
      desc: 'Raat ke 1 baje highway dhaba, tandoori chai aur high-bass Punjabi & retro driving hits — nonstop long-drive Punjabi radio online free without ads.',
    },
    'highway_dhaba': {
      title: 'Late Night Highway Dhaba Radio – Punjabi & Long Drive Hits | VybZ Music',
      desc: 'Raat ke 1 baje highway dhaba, tandoori chai aur high-bass Punjabi & retro driving hits — nonstop long-drive Punjabi radio online free without ads.',
    },
    'corporate-majdoor': {
      title: 'Corporate Majdoor Radio – 24/7 Hindi Lo-Fi Beats for Work & Study | VybZ Music',
      desc: 'Office Excel, late-night deadlines aur peaceful Hindi Lo-Fi chill beats — 24/7 Bollywood Lo-Fi radio for coding, study & deep work focus without ads.',
    },
    'corporate_majdoor': {
      title: 'Corporate Majdoor Radio – 24/7 Hindi Lo-Fi Beats for Work & Study | VybZ Music',
      desc: 'Office Excel, late-night deadlines aur peaceful Hindi Lo-Fi chill beats — 24/7 Bollywood Lo-Fi radio for coding, study & deep work focus without ads.',
    },
    'corporate-chill': {
      title: 'Corporate Majdoor Radio – 24/7 Hindi Lo-Fi Beats for Work & Study | VybZ Music',
      desc: 'Office Excel, late-night deadlines aur peaceful Hindi Lo-Fi chill beats — 24/7 Bollywood Lo-Fi radio for coding, study & deep work focus without ads.',
    },
    'corporate_chill': {
      title: 'Corporate Majdoor Radio – 24/7 Hindi Lo-Fi Beats for Work & Study | VybZ Music',
      desc: 'Office Excel, late-night deadlines aur peaceful Hindi Lo-Fi chill beats — 24/7 Bollywood Lo-Fi radio for coding, study & deep work focus without ads.',
    },
    'bartan-time': {
      title: 'Bartan Time Radio – Jhaadu, Pocha & High Energy Dance Hits | VybZ Music',
      desc: 'Jhaadu, pocha, bartan aur full-volume Bollywood dance hits — turn boring daily chores into a high-energy desi party playlist without ads.',
    },
    'bartan_time': {
      title: 'Bartan Time Radio – Jhaadu, Pocha & High Energy Dance Hits | VybZ Music',
      desc: 'Jhaadu, pocha, bartan aur full-volume Bollywood dance hits — turn boring daily chores into a high-energy desi party playlist without ads.',
    },
    'alfaaz-ehsaas': {
      title: 'Alfaaz & Ehsaas Radio – Poetic Urdu Indie & Acoustic Hits | VybZ Music',
      desc: 'Gehri shayari, Urdu indie poetry aur soulful acoustic tracks like Jhol, Khasara & Faasle — listen to peaceful indie Hindi-Urdu melodies ad-free without login.',
    },
    'alfaaz_ehsaas': {
      title: 'Alfaaz & Ehsaas Radio – Poetic Urdu Indie & Acoustic Hits | VybZ Music',
      desc: 'Gehri shayari, Urdu indie poetry aur soulful acoustic tracks like Jhol, Khasara & Faasle — listen to peaceful indie Hindi-Urdu melodies ad-free without login.',
    },
    'hostel-ki-raat': {
      title: 'Hostel Ki Raat Radio – 2 AM Maggi Jam & College Nostalgia Songs | VybZ Music',
      desc: '2 AM Maggi, hostel ki chhat, acoustic guitar jamming aur Lucky Ali classics — stream nostalgic college yaari, friendship & late-night Hindi songs online free.',
    },
    'hostel_ki_raat': {
      title: 'Hostel Ki Raat Radio – 2 AM Maggi Jam & College Nostalgia Songs | VybZ Music',
      desc: '2 AM Maggi, hostel ki chhat, acoustic guitar jamming aur Lucky Ali classics — stream nostalgic college yaari, friendship & late-night Hindi songs online free.',
    },
    'train-ki-khidki': {
      title: 'Train Ki Khidki Radio – Window Seat Safar & Travel Classics | VybZ Music',
      desc: 'Sleeper coach ki window seat, guzarte ped aur Chaiyya Chaiyya — stream evergreen Indian train journey, safar & road trip Bollywood songs ad-free.',
    },
    'train_ki_khidki': {
      title: 'Train Ki Khidki Radio – Window Seat Safar & Travel Classics | VybZ Music',
      desc: 'Sleeper coach ki window seat, guzarte ped aur Chaiyya Chaiyya — stream evergreen Indian train journey, safar & road trip Bollywood songs ad-free.',
    },
  };

  if (clean.startsWith('/vibes/') || clean.startsWith('/vibe/')) {
    const slug = clean.split('/')[2];
    const v = vibeMap[slug];
    if (v) return { title: v.title, description: v.desc };

    const formatted = slug
      .split(/[-_]+/)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');
    return {
      title: `${formatted} Radio – Indian Ambient Vibe Station | VybZ Music`,
      description: `Stream ${formatted} ambient vibe music on VybZ Music. 100% ad-free with fast streaming.`,
      isUnknown: !SLUG_TO_WORLD_ID[slug],
    };
  }

  if (clean === '/search') {
    return {
      title: 'Search Hindi, Bollywood & Punjabi Songs – Ad-Free | VybZ Music',
      description: 'Instantly search 1,000+ curated Bollywood, 90s, Punjabi & Indie songs, artists, and lyrics ad-free without login on VybZ Music.',
    };
  }

  if (clean === '/moods') {
    return {
      title: 'Explore Indian Music Moods – Romance, Heartbreak, Lo-Fi, Ghazal & Bhakti | VybZ Music',
      description: 'Browse all 10 curated Indian music moods on VybZ Music: Romance, Heartbreak, Lo-Fi & Chill, Long Drive, Ghazal, Party, Attitude, 90s Classics, Sufi & Bhakti.',
    };
  }

  if (clean.startsWith('/moods/')) {
    const slug = (clean.split('/')[2] || '').toLowerCase();
    const titles = {
      romance: 'Romantic Bollywood Songs – Ad-Free Love Mix | VybZ Music',
      heartbreak: 'Heartbreak & Sad Hindi Songs – Emotional Mix | VybZ Music',
      lofi: 'Hindi Lo-Fi & Chill – Late Night Acoustic Mix | VybZ Music',
      'long-drive': 'Long Drive & Safar Hindi Songs – Road Trip Mix | VybZ Music',
      ghazal: 'Ghazal & Mehfil – Jagjit Singh & Timeless Ghazals | VybZ Music',
      party: 'Bollywood Party & Desi Dance Beats | VybZ Music',
      attitude: 'Punjabi Swag, Attitude & Workout Mix | VybZ Music',
      '90s': 'Best of 90s Bollywood Songs – Kumar Sanu & Udit Narayan | VybZ Music',
      sufi: 'Sufi & Roohani Soul – Qawwali & A.R. Rahman Hits | VybZ Music',
      bhakti: 'Bhakti & Bhajan – Hanuman Chalisa, Aarti & Mantras | VybZ Music',
    };
    if (titles[slug]) {
      return {
        title: titles[slug],
        description: `Stream curated ${slug.replace('-', ' ')} Indian songs 100% free and ad-free without login on VybZ Music.`,
      };
    }
    return {
      title: 'Mood Not Found | VybZ Music',
      description: 'Explore 10 curated Indian music moods on VybZ Music.',
      isUnknown: true,
    };
  }

  if (clean === '/artists') {
    return {
      title: '50 Popular Bollywood & Punjabi Artists – Top 20 Hits Each | VybZ Music',
      description: 'Discover 50 legendary Indian artists including Arijit Singh, Pritam, A.R. Rahman, Shreya Ghoshal, Diljit Dosanjh, and more on VybZ Music.',
    };
  }

  if (clean.startsWith('/artist/')) {
    const artId = clean.replace('/artist/', '').trim();
    const artistObj = ARTISTS_CATALOG.find((a) => a.id === artId);
    const artName = artistObj
      ? artistObj.name
      : artId
          .split(/[-_]+/)
          .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
          .join(' ');
    const taglineText = artistObj?.tagline ? ` (${artistObj.tagline})` : '';
    return {
      title: `${artName} – Top 20 Songs & Hits | VybZ Music`,
      description: `Stream top 20 verified hit songs by ${artName}${taglineText} on VybZ Music. 100% ad-free with zero buffer.`,
      isUnknown: !artistObj,
    };
  }

  if (clean === '/playlists') {
    return {
      title: 'My Playlists – Custom Indian Music Mixes | VybZ Music',
      description: 'Create and organize your favorite Bollywood, Punjabi, and Retro playlists on VybZ Music.',
    };
  }

  if (clean === '/liked') {
    return {
      title: 'Liked Songs – Favorite Indian Tracks | VybZ Music',
      description: 'Your personal collection of liked songs and favorite tracks on VybZ Music.',
    };
  }

  if (clean === '/download' || clean === '/app') {
    return {
      title: 'Download VybZ Music APK – Free Music App for Android Without Ads',
      description: 'Download official VybZ Music Android APK (v3.5.2 • 10.2 MB). Free music app for Android without ads, no login required, continuous background playback, and synced lyrics.',
    };
  }

  if (clean === '/about') {
    return {
      title: 'About VybZ Music – Indian Ambient Mood & Vibe Discovery Platform',
      description: 'Discover the story behind VybZ Music. Born for cutting chai tapris, hostel midnight jams, and monsoon rain nostalgia. 10 ambient vibe stations, 100% ad-free.',
    };
  }

  if (clean === '/faq') {
    return {
      title: 'FAQ & Supported Devices | VybZ Music Help Center',
      description: 'Frequently asked questions about VybZ Music. Learn how to stream 100% free with zero ads, install the Android background audio APK, and setup on iPhone or PC.',
    };
  }

  if (clean === '/privacy') {
    return {
      title: 'Privacy Policy | VybZ Music Platform Transparency',
      description: 'Read the official VybZ Music Privacy Policy. We do not sell user data. Your playlists and history are stored locally on your device.',
    };
  }

  if (clean === '/terms') {
    return {
      title: 'Terms of Service | VybZ Music Player Guidelines',
      description: 'Official Terms of Service for VybZ Music. Learn about non-commercial personal usage guidelines and YouTube API platform compliance.',
    };
  }

  if (clean === '/dmca' || clean === '/disclaimer') {
    return {
      title: 'DMCA & Content Disclaimer | VybZ Music Rights & Attribution',
      description: 'Official DMCA copyright and content attribution disclaimer for VybZ Music. All media is streamed via official YouTube IFrame API. Contact: vybzmusic7@gmail.com.',
    };
  }

  // Any custom or newly added route (e.g. /my-new-vibe, /retro, /example)
  const customSlug = clean.replace(/^\//, '').trim();
  if (customSlug) {
    const v = vibeMap[customSlug];
    if (v) return { title: v.title, description: v.desc };

    const formatted = customSlug
      .split(/[-_]+/)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');
    return {
      title: `${formatted} | VybZ Music`,
      description: `Explore ${formatted} on VybZ Music – Indian Music Player & Ambient Vibe Hub.`,
      isUnknown: true,
    };
  }

  return null;
}

function isExcessiveDuration(dur) {
  if (!dur) return false;
  if (typeof dur === 'number') {
    return dur > 1200; // > 20 minutes (1200 seconds)
  }
  if (typeof dur === 'string') {
    const clean = dur.trim();
    if (!clean) return false;
    const parts = clean.split(':').map((p) => parseInt(p, 10));
    // If format is HH:MM:SS or more (parts.length >= 3), it has hours -> REJECT!
    if (parts.length >= 3) {
      return true;
    }
    // If format is MM:SS (parts.length === 2)
    if (parts.length === 2) {
      const minutes = parts[0];
      if (isNaN(minutes)) return false;
      return minutes > 20; // > 20 minutes -> REJECT!
    }
  }
  return false;
}

function isNonMusic(t, duration) {
  if (!t) return true;
  if (duration && isExcessiveDuration(duration)) return true;

  const s = t.toLowerCase();

  // 1. Standard non-music categories
  const nonMusicKeywords = [
    'standup', 'stand-up', 'comedy', 'roast', 'vlog', 'prank', 'podcast', 'news',
    'trailer', 'teaser', 'interview', 'reaction', 'episode', 'review', 'talk show',
    'highlights', 'cricket', 'football', 'kabaddi', 'match', 'web series', 'shorts',
    'behind the scene', 'making of', 'uncut', 'jukebox', 'all songs', 'non stop',
    'nonstop', 'top 10', 'top 20', 'top 50', 'mashup'
  ];
  if (nonMusicKeywords.some((k) => s.includes(k))) return true;

  // 2. Explicit full-length movies (Hindi, Bollywood, South, Action, etc.)
  const explicitFullMovieRegex =
    /(?:full\s+(?:hindi\s+|action\s+|south\s+|bollywood\s+)?(?:movie|film)|(?:hindi|bollywood|south)\s+full\s+(?:movie|film)|complete\s+movie|पूरी\s*(?:फिल्म|मूवी)|धमाकेदार\s*एक्शन\s*फिल्म|एक्शन\s*फिल्म|ब्लॉकबस्टर\s*हिंदी\s*(?:मूवी|film|फिल्म)|फुल\s*(?:मूवी|फिल्म))/i;
  if (explicitFullMovieRegex.test(s)) return true;

  // 3. General movie patterns (Blockbuster Film, Bollywood Movie, etc.)
  const generalMovieRegex =
    /(?:(?:hindi|bollywood|south)\s+(?:movie|film|movies)|blockbuster\s+(?:new\s+)?(?:movie|film|hindi\s+film)|हिंदी\s*(?:मूवी|फिल्म))/i;
  if (generalMovieRegex.test(s)) {
    const isSongIndicator = /(?:song|songs|audio|lyrical|video\s+song|track|soundtrack|ost)/i.test(s);
    if (!isSongIndicator) {
      return true;
    }
  }

  return false;
}

function extractDurationFromLockup(vm) {
  try {
    const overlays =
      vm?.contentImage?.thumbnailViewModel?.overlays ||
      vm?.contentImage?.collectionThumbnailViewModel?.primaryThumbnail?.thumbnailViewModel?.overlays ||
      [];
    for (const ov of overlays) {
      const badges = ov?.thumbnailBottomOverlayViewModel?.badges || [];
      for (const b of badges) {
        if (b?.thumbnailBadgeViewModel?.text) {
          return b.thumbnailBadgeViewModel.text;
        }
      }
    }
  } catch {}
  return '';
}

async function filterEmbeddableVideos(items, maxLimit = 20, maxBatch = 20, timeoutMs = 1800) {
  if (!Array.isArray(items) || items.length === 0) return [];
  const batch = items.slice(0, Math.min(items.length, maxBatch));
  const checks = await Promise.allSettled(
    batch.map(async (item) => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const res = await fetch(
          `https://www.youtube.com/oembed?url=${encodeURIComponent(
            `https://www.youtube.com/watch?v=${item.id}`
          )}&format=json`,
          { signal: controller.signal }
        );
        if (res.status === 401 || res.status === 403 || res.status === 404) {
          return false;
        }
        return true;
      } catch {
        // Keep tentatively on timeout so slow edge sockets never stall or drop valid search results
        return true;
      } finally {
        clearTimeout(timer);
      }
    })
  );
  const verified = [];
  for (let i = 0; i < batch.length; i++) {
    if (checks[i]?.status === 'fulfilled' && checks[i].value === true) {
      verified.push(batch[i]);
      if (verified.length >= maxLimit) break;
    }
  }
  return verified.length > 0 ? verified : items.slice(0, maxLimit);
}

const ALLOWED_API_ORIGINS = new Set([
  'https://vybzmusic.online',
  'https://www.vybzmusic.online',
  'https://vybz.7yashshakya.workers.dev',
]);

function isAllowedOriginValue(origin) {
  if (!origin) return false;
  if (ALLOWED_API_ORIGINS.has(origin)) return true;
  return /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin);
}

function isApiRequestAuthorized(request) {
  const ua = request.headers.get('User-Agent') || '';
  if (ua.includes('VybZApp/')) return true;

  const origin = request.headers.get('Origin') || '';
  if (origin) {
    return isAllowedOriginValue(origin);
  }

  const referer = request.headers.get('Referer') || '';
  if (referer) {
    try {
      const refOrigin = new URL(referer).origin;
      return isAllowedOriginValue(refOrigin);
    } catch {
      return false;
    }
  }

  // Allow direct same-origin / server health checks with no browser Origin/Referer
  return true;
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    // Block external websites from hotlinking /api/* endpoints
    if (url.pathname.startsWith('/api/')) {
      const reqOrigin = request.headers.get('Origin') || '';
      if (!isApiRequestAuthorized(request)) {
        return new Response(JSON.stringify({ error: 'Forbidden' }), {
          status: 403,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (request.method === 'OPTIONS') {
        return new Response(null, {
          status: 204,
          headers: {
            'Access-Control-Allow-Origin': isAllowedOriginValue(reqOrigin)
              ? reqOrigin
              : 'https://vybzmusic.online',
            'Access-Control-Allow-Methods': 'GET, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type',
          },
        });
      }
    }

    // -1. Dedicated APK Download Endpoint (Supports https://vybzmusic.online/vybz.apk, /vybz-v2.9.3.apk, etc.)
    if (url.pathname.toLowerCase().endsWith('.apk')) {
      try {
        const apkReq = new Request(new URL('/VybZ.apk', request.url), request);
        const apkRes = await env.ASSETS.fetch(apkReq);
        const headers = new Headers(apkRes.headers);
        headers.set('Content-Type', 'application/vnd.android.package-archive');
        headers.set('X-Robots-Tag', 'noindex, nofollow');
        headers.set('Cache-Control', 'private, no-cache, no-store, max-age=0, must-revalidate');
        headers.set('CDN-Cache-Control', 'no-store, no-cache, max-age=0');
        headers.set('Cloudflare-CDN-Cache-Control', 'no-store, no-cache, max-age=0');
        const rawFileName = url.pathname.split('/').pop() || 'vybz.apk';
        headers.set('Content-Disposition', `attachment; filename="${rawFileName}"`);
        return new Response(apkRes.body, {
          status: 200,
          headers,
        });
      } catch (e) {
        return new Response('APK download failed: ' + e.message, { status: 500 });
      }
    }

    // -1. Live Version Endpoint for zero-lag iOS/Android/PWA cache busting
    if (url.pathname === '/api/version') {
      return new Response(JSON.stringify({ version: '2.7.7-permanent-navigation-fix', timestamp: Date.now() }), {
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
          'Cache-Control': 'private, no-cache, no-store, max-age=0, must-revalidate',
          'CDN-Cache-Control': 'no-store, no-cache, max-age=0',
          'Cloudflare-CDN-Cache-Control': 'no-store, no-cache, max-age=0',
          'Pragma': 'no-cache',
          'Expires': '0',
        },
      });
    }

    // -1.1 Live APK Version Endpoint for instant Android in-app update trigger (Uncached API route bypasses PWA ServiceWorker)
    if (url.pathname === '/api/apk-version' || url.pathname === '/api/version-apk' || url.pathname === '/version.json') {
      return new Response(JSON.stringify({
        latestVersion: '3.5.2',
        versionCode: 22,
        webBuildId: '1798134777579',
        minVersion: '2.9.0',
        apkUrl: 'https://vybzmusic.online/vybz.apk',
        title: 'VybZ v3.5.2 Clean Master Release, Live Web Sync & Daily Vibes 🚀',
        releaseNotes: 'Zero extra permissions, Live Web Sync with offline fallback, 7-day smart mood reminders (2/day, never interrupts playback), and dynamic non-intrusive updates.',
        timestamp: Date.now(),
      }), {
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
          'Cache-Control': 'private, no-cache, no-store, max-age=0, must-revalidate',
          'CDN-Cache-Control': 'no-store, no-cache, max-age=0',
          'Cloudflare-CDN-Cache-Control': 'no-store, no-cache, max-age=0',
          'Pragma': 'no-cache',
          'Expires': '0',
        },
      });
    }

    // 0. Live YouTube Music India Top 25 Chart Endpoint (Edge-cached for 1 hour per mode)
    if (url.pathname === '/api/top25') {
      try {
        const rawMode = url.searchParams.get('mode') || 'all';
        const mode = rawMode === 'daily' || rawMode === 'weekly' ? rawMode : 'all';
        const forceRefresh = url.searchParams.get('refresh') === '1';
        const cache = typeof caches !== 'undefined' ? caches.default : null;
        const cacheKey = new Request(`https://vybzmusic.online/api/top25?v=4&mode=${mode}`);
        if (cache && !forceRefresh) {
          const cachedRes = await cache.match(cacheKey);
          if (cachedRes) return cachedRes;
        }

        const chart = await fetchLiveIndiaTop25(mode);
        if (!chart) {
          return new Response(JSON.stringify({ error: 'Unable to fetch live India chart' }), {
            status: 502,
            headers: {
              'Content-Type': 'application/json',
              'Access-Control-Allow-Origin': '*',
            },
          });
        }
        const response = new Response(JSON.stringify(chart), {
          headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*',
            'Cache-Control': 'public, max-age=3600',
          },
        });
        if (cache && ctx?.waitUntil) {
          ctx.waitUntil(cache.put(cacheKey, response.clone()));
        }
        return response;
      } catch (err) {
        return new Response(JSON.stringify({ error: String(err) }), {
          status: 500,
          headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*',
          },
        });
      }
    }

    // 0.5 Synchronized & Plain Lyrics Endpoint (LRCLIB Integration with Strict Title & Duration Matching)
    if (url.pathname === '/api/lyrics') {
      const rawTrack = url.searchParams.get('track') || '';
      const rawArtist = url.searchParams.get('artist') || '';
      const rawDuration = parseFloat(url.searchParams.get('duration') || '0');

      if (!rawTrack.trim()) {
        return new Response(JSON.stringify({ error: 'Missing track parameter' }), {
          status: 400,
          headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*',
          },
        });
      }

      // Clean track title (strip bracketed text like [Official Audio], (Lyrics), etc.)
      const cleanTrack = rawTrack
        .replace(
          /[([][^\])]*?(official|video|audio|lyrics|lyrical|full song|teaser|trailer|4k|hd|remix|slowed|reverb)[^\])]*?[\])]/gi,
          ''
        )
        .replace(/[-|].*$/, '')
        .trim();
      const cleanArtist = rawArtist
        .replace(/[([][^\])]*?[\])]/g, '')
        .split(/[,&x/]/i)[0]
        .replace(/\b(feat|ft)\b.*$/i, '')
        .trim();

      // Transliteration normalizer for Indian songs (handles aa/a, ee/i, oo/u, ein/en, etc.)
      const normalizeText = (s) =>
        (s || '')
          .toLowerCase()
          .replace(/ein\b/g, 'en')
          .replace(/ee/g, 'i')
          .replace(/oo/g, 'u')
          .replace(/aa/g, 'a')
          .replace(/suroor/g, 'saroor')
          .replace(/saawan/g, 'sawan')
          .replace(/[^a-z0-9]/g, ' ')
          .replace(/\s+/g, ' ')
          .trim();

      // Words matcher helper: ensures candidate actually contains core words of the track
      const isTrackMatch = (candidateTitle) => {
        if (!candidateTitle) return false;
        const normTarget = normalizeText(cleanTrack);
        const normCand = normalizeText(candidateTitle);
        if (normCand.includes(normTarget) || normTarget.includes(normCand)) return true;

        const w1 = normTarget.split(' ').filter((w) => w.length > 2);
        const w2 = normCand.split(' ').filter((w) => w.length > 2);
        if (!w1.length || !w2.length) return false;
        const common = w1.filter((w) => w2.includes(w));
        return common.length >= Math.ceil(Math.min(w1.length, w2.length) * 0.5);
      };

      try {
        let result = null;
        let fallbackPlain = null;

        // Multi-stage queries to maximize match coverage across spelling & tagging variations
        const normTitle = normalizeText(cleanTrack);
        const searchQueries = [
          `${cleanTrack} ${cleanArtist}`.trim(),
          cleanTrack,
          `${cleanArtist} ${cleanTrack}`.trim(),
          cleanTrack.split(/\s+/).slice(0, 3).join(' ') + (cleanArtist ? ` ${cleanArtist}` : ''),
          cleanTrack.split(/\s+/).slice(0, 3).join(' '),
          normTitle !== cleanTrack.toLowerCase() ? normTitle : '',
        ].filter((q, idx, arr) => q && q.length >= 3 && arr.indexOf(q) === idx);

        for (const query of searchQueries) {
          try {
            const sUrl = `https://lrclib.net/api/search?q=${encodeURIComponent(query)}`;
            const sRes = await fetch(sUrl, {
              headers: { 'User-Agent': 'VybZMusicApp/1.0 (https://vybzmusic.online)' },
            });
            if (!sRes.ok) continue;
            const list = await sRes.json();
            if (!Array.isArray(list) || list.length === 0) continue;

            const validMatches = list.filter((item) => isTrackMatch(item.trackName));
            if (!validMatches.length) continue;

            // 1. Look for synced lyrics first
            const withSynced = validMatches.filter(
              (item) => item.syncedLyrics && item.syncedLyrics.trim().length > 0
            );

            if (withSynced.length > 0) {
              if (rawDuration > 0) {
                withSynced.sort(
                  (a, b) => Math.abs((a.duration || 0) - rawDuration) - Math.abs((b.duration || 0) - rawDuration)
                );
              }
              result = withSynced[0];
              break; // Found best synced lyrics, exit search
            }

            // 2. Keep best plain lyrics candidate as reliable fallback
            if (!fallbackPlain) {
              const withPlain = validMatches.find(
                (item) => item.plainLyrics && item.plainLyrics.trim().length > 0
              );
              if (withPlain) fallbackPlain = withPlain;
            }
          } catch { }
        }

        // Use plain lyrics fallback if no synced lyrics were found
        if (!result && fallbackPlain) {
          result = fallbackPlain;
        }

        if (result && (result.syncedLyrics || result.plainLyrics)) {
          return new Response(
            JSON.stringify({
              syncedLyrics: result.syncedLyrics || null,
              plainLyrics: result.plainLyrics || null,
              trackName: result.trackName || cleanTrack,
              artistName: result.artistName || cleanArtist,
            }),
            {
              headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
                'Cache-Control': 'public, max-age=86400',
              },
            }
          );
        }

        return new Response(JSON.stringify({ syncedLyrics: null, plainLyrics: null }), {
          headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*',
            'Cache-Control': 'public, max-age=3600',
          },
        });
      } catch (err) {
        return new Response(JSON.stringify({ syncedLyrics: null, plainLyrics: null, error: String(err) }), {
          headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*',
          },
        });
      }
    }

    // 1. YouTube Search API Endpoint
    if (url.pathname === '/api/search') {
      const query = url.searchParams.get('q');
      if (!query) {
        return new Response(JSON.stringify({ error: 'Missing query parameter q' }), {
          status: 400,
          headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*',
          },
        });
      }

      try {
        const cache = typeof caches !== 'undefined' ? caches.default : null;
        const searchCacheKey = new Request(
          `https://vybzmusic.online/api/search?v=4&q=${encodeURIComponent(query.toLowerCase().trim())}`
        );
        if (cache) {
          const cachedSearch = await cache.match(searchCacheKey);
          if (cachedSearch) return cachedSearch;
        }

        const videos = [];

        // 1. Primary: YouTube Music (WEB_REMIX) Full Search (Fuzzy Lyrics + Top Result + Songs & Videos)
        try {
          const ytmCtrl = new AbortController();
          const ytmTimer = setTimeout(() => ytmCtrl.abort(), 2500);
          try {
            const ytmRes = await fetch('https://music.youtube.com/youtubei/v1/search', {
              method: 'POST',
              signal: ytmCtrl.signal,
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
                query,
              }),
            });

            if (ytmRes.ok) {
              const ytmData = await ytmRes.json();
              const contents =
                ytmData?.contents?.tabbedSearchResultsRenderer?.tabs?.[0]?.tabRenderer?.content
                  ?.sectionListRenderer?.contents || [];

              const seenIds = new Set();

              // Extract Top Result Hero Card (musicCardShelfRenderer)
              const card = contents.find((c) => c.musicCardShelfRenderer)?.musicCardShelfRenderer;
              if (card) {
                const cardId =
                  card.onTap?.watchEndpoint?.videoId ||
                  card.buttons?.[0]?.buttonRenderer?.command?.watchEndpoint?.videoId ||
                  '';
                const cardTitle = (card.title?.runs || []).map((t) => t.text).join('').trim();
                const cardSubRaw = (card.subtitle?.runs || []).map((t) => t.text).join('').trim();
                if (cardId && cardId.length === 11 && cardTitle && !isNonMusic(cardTitle, '')) {
                  const subParts = cardSubRaw.split('•').map((s) => s.trim()).filter(Boolean);
                  const firstPart = (subParts[0] || '').toLowerCase();
                  const mediaType = firstPart === 'video' ? 'video' : 'song';
                  const lastPart = subParts[subParts.length - 1] || '';
                  const hasDur = /^\d{1,2}:\d{2}(?::\d{2})?$/.test(lastPart);
                  const duration = hasDur ? lastPart : '';
                  const cleanParts = subParts.filter(
                    (p, idx) =>
                      !(idx === 0 && (p.toLowerCase() === 'song' || p.toLowerCase() === 'video')) &&
                      !(hasDur && idx === subParts.length - 1)
                  );
                  seenIds.add(cardId);
                  videos.push({
                    id: cardId,
                    title: cardTitle,
                    artist: cleanParts.join(' • ') || 'YouTube Music',
                    duration,
                    thumbnail: `https://img.youtube.com/vi/${cardId}/mqdefault.jpg`,
                    mediaType,
                    isTopResult: true,
                  });
                }
              }

              // Extract Songs & Videos from both musicShelfRenderer and itemSectionRenderer
              const listItems = [
                ...contents.flatMap((c) => c.musicShelfRenderer?.contents || []),
                ...contents.flatMap((c) => c.itemSectionRenderer?.contents || []),
              ];

              for (const item of listItems) {
                const r = item.musicResponsiveListItemRenderer;
                const id = r?.playlistItemData?.videoId;
                if (!id || id.length !== 11 || seenIds.has(id)) continue;
                const cols = (r.flexColumns || []).map((c) =>
                  (c?.musicResponsiveListItemFlexColumnRenderer?.text?.runs || [])
                    .map((t) => t.text)
                    .join('')
                );
                const title = (cols[0] || '').trim();
                const metaRaw = (cols[1] || '').trim();
                const metaParts = metaRaw.split('•').map((s) => s.trim()).filter(Boolean);
                const firstPart = (metaParts[0] || '').toLowerCase();
                const mediaType = firstPart === 'video' ? 'video' : 'song';
                const lastPart = metaParts[metaParts.length - 1] || '';
                const hasDur = /^\d{1,2}:\d{2}(?::\d{2})?$/.test(lastPart);
                const duration = hasDur ? lastPart : '';
                const cleanParts = metaParts.filter(
                  (p, idx) =>
                    !(idx === 0 && (p.toLowerCase() === 'song' || p.toLowerCase() === 'video')) &&
                    !(hasDur && idx === metaParts.length - 1)
                );
                const artist = cleanParts.join(' • ') || 'YouTube Music';
                if (!title || isNonMusic(title, duration)) continue;
                seenIds.add(id);
                videos.push({
                  id,
                  title,
                  artist,
                  duration,
                  thumbnail: `https://img.youtube.com/vi/${id}/mqdefault.jpg`,
                  mediaType,
                });
              }
            }
          } finally {
            clearTimeout(ytmTimer);
          }
        } catch {
          // Fall back to standard YouTube InnerTube if YouTube Music fails/times out
        }

        // 2. Fallback: YouTube InnerTube WEB Search (with strict 2500ms timeout)
        if (videos.length === 0) {
          try {
            const itCtrl = new AbortController();
            const itTimer = setTimeout(() => itCtrl.abort(), 2500);
            try {
              const innerTubeRes = await fetch('https://www.youtube.com/youtubei/v1/search', {
                method: 'POST',
                signal: itCtrl.signal,
                headers: {
                  'Content-Type': 'application/json',
                  'User-Agent':
                    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                },
                body: JSON.stringify({
                  context: {
                    client: {
                      clientName: 'WEB',
                      clientVersion: '2.20240101.01.00',
                      hl: 'en',
                      gl: 'IN',
                    },
                  },
                  query,
                }),
              });

              if (innerTubeRes.ok) {
                const itData = await innerTubeRes.json();
                const itContents =
                  itData.contents?.twoColumnSearchResultsRenderer?.primaryContents
                    ?.sectionListRenderer?.contents?.[0]?.itemSectionRenderer
                    ?.contents || [];

                for (const item of itContents) {
                  const vr = item.videoRenderer;
                  if (vr && vr.videoId) {
                    const title = vr.title?.runs?.[0]?.text || '';
                    const artist = vr.ownerText?.runs?.[0]?.text || 'YouTube';
                    const duration = vr.lengthText?.simpleText || '';
                    if (!title || isNonMusic(title, duration)) continue;
                    const thumbnail =
                      vr.thumbnail?.thumbnails?.slice(-1)[0]?.url ||
                      `https://img.youtube.com/vi/${vr.videoId}/mqdefault.jpg`;

                    videos.push({
                      id: vr.videoId,
                      title,
                      artist,
                      duration,
                      thumbnail,
                    });
                  }
                }
              }
            } finally {
              clearTimeout(itTimer);
            }
          } catch {
            // InnerTube failed, proceed to HTML fallback
          }
        }

        // 2. Fallback: Direct YouTube HTML Search
        if (videos.length === 0) {
          try {
            const ytUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
            const ytRes = await fetch(ytUrl, {
              headers: {
                'User-Agent':
                  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                'Accept-Language': 'en-US,en;q=0.9',
              },
            });

            const html = await ytRes.text();
            const match =
              html.match(/var ytInitialData = ({.*?});<\/script>/) ||
              html.match(/ytInitialData\s*=\s*({.+?});/);

            if (match) {
              const json = JSON.parse(match[1]);
              const contents =
                json.contents?.twoColumnSearchResultsRenderer?.primaryContents
                  ?.sectionListRenderer?.contents?.[0]?.itemSectionRenderer
                  ?.contents || [];

              for (const item of contents) {
                const vr = item.videoRenderer;
                if (vr && vr.videoId) {
                  const title = vr.title?.runs?.[0]?.text || '';
                  const artist = vr.ownerText?.runs?.[0]?.text || 'YouTube';
                  const duration = vr.lengthText?.simpleText || '';
                  if (!title || isNonMusic(title, duration)) continue;
                  const thumbnail =
                    vr.thumbnail?.thumbnails?.slice(-1)[0]?.url ||
                    `https://img.youtube.com/vi/${vr.videoId}/mqdefault.jpg`;

                  videos.push({
                    id: vr.videoId,
                    title,
                    artist,
                    duration,
                    thumbnail,
                  });
                }
              }
            }
          } catch {
            // Both methods failed
          }
        }

        const verifiedVideos = await filterEmbeddableVideos(videos, 15, 6, 450);
        const searchResponse = new Response(JSON.stringify({ results: verifiedVideos }), {
          headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*',
            'Cache-Control': 'public, max-age=1800',
          },
        });
        if (cache && ctx?.waitUntil && verifiedVideos.length > 0) {
          ctx.waitUntil(cache.put(searchCacheKey, searchResponse.clone()));
        }
        return searchResponse;
      } catch (err) {
        return new Response(JSON.stringify({ error: String(err) }), {
          status: 500,
          headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*',
          },
        });
      }
    }

    // 2. YouTube Watch-Next / Related Video API Endpoint (Pure Music Only, Anti-Comedy/Podcast)
    if (url.pathname === '/api/related') {
      const videoId = url.searchParams.get('v');
      const currentTitle = (url.searchParams.get('title') || '').toLowerCase();
      const currentArtist = (url.searchParams.get('artist') || '').toLowerCase();
      if (!videoId) {
        return new Response(JSON.stringify({ error: 'Missing videoId' }), {
          status: 400,
          headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*',
          },
        });
      }

      try {
        // 1. Primary: YouTube Music Official Radio Mix (playlistId: "RD" + videoId) with safe fallback
        let nextData = null;
        try {
          const ytMixRes = await fetch('https://www.youtube.com/youtubei/v1/next', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Origin': 'https://www.youtube.com',
              'Referer': 'https://www.youtube.com/',
              'User-Agent':
                'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            },
            body: JSON.stringify({
              context: {
                client: {
                  clientName: 'WEB',
                  clientVersion: '2.20240101.01.00',
                  hl: 'en',
                  gl: 'IN',
                },
              },
              videoId,
              playlistId: `RD${videoId}`,
            }),
          });
          if (ytMixRes.ok) {
            const txt = await ytMixRes.text();
            if (txt.trim().startsWith('{')) {
              nextData = JSON.parse(txt);
            }
          }
        } catch {
          nextData = null;
        }

        // Fallback: Standard Watch-Next without playlistId if RD failed or returned non-JSON
        if (!nextData) {
          const ytRes = await fetch('https://www.youtube.com/youtubei/v1/next', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Origin': 'https://www.youtube.com',
              'Referer': 'https://www.youtube.com/',
              'User-Agent':
                'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            },
            body: JSON.stringify({
              context: {
                client: {
                  clientName: 'WEB',
                  clientVersion: '2.20240101.01.00',
                  hl: 'en',
                  gl: 'IN',
                },
              },
              videoId,
            }),
          });
          if (ytRes.ok) {
            const txt = await ytRes.text();
            if (txt.trim().startsWith('{')) {
              nextData = JSON.parse(txt);
            }
          }
        }

        const relatedVideos = [];

        function cleanTitle(t) {
          return t
            .toLowerCase()
            .replace(/official\s*(video|audio|music\s*video|lyric\s*video|hd)/gi, '')
            .replace(/full\s*(video|song|audio)/gi, '')
            .replace(/[[({].*?[\])}]/g, '')
            .replace(/[^a-z0-9]/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
        }

        function extractMovieName(rawTitle, artist) {
          if (!rawTitle) return null;
          const parts = rawTitle.split(/[|\-–]/).map((p) => p.trim());
          if (parts.length < 2) return null;
          const blacklist = [
            'official video', 'official audio', 'lyrical video', 'lyric video',
            'video song', 'audio song', 'full video', 'full song', '4k', '8k', 'hd',
            'old hindi songs', 'purane gane', 'hindi songs', 'bollywood songs',
            'remix', 'lofi', 'slowed', 'reverb', 'mashup', 'cover'
          ];
          for (let i = 1; i < parts.length; i++) {
            const p = parts[i];
            const low = p.toLowerCase();
            if (low.length < 3 || low.length > 35) continue;
            if (artist && low.includes(artist.toLowerCase())) continue;
            if (blacklist.some((b) => low.includes(b))) continue;
            if (low.includes('song') || low.includes('music') || low.includes('singer') || low.includes('audio')) continue;
            return p;
          }
          return null;
        }

        function isSameTrack(candTitle, curTitle) {
          if (!candTitle || !curTitle) return false;
          const lowCand = candTitle.toLowerCase();
          const lowCur = curTitle.toLowerCase();
          if (lowCand.trim() === lowCur.trim()) return true;

          // Filter out slowed/reverb/mashup/cover/dub versions when candidate shares key words
          const remixOrDub = /(slowed|reverb|mashup|lofi|lo-fi|vostfr|castellano|unplugged|cover|karaoke|instrumental|8d audio|speed up|sped up)/i;
          const c1 = cleanTitle(candTitle).split(' ').filter((w) => w.length > 2);
          const c2 = cleanTitle(curTitle).split(' ').filter((w) => w.length > 2);
          if (c1.length === 0 || c2.length === 0) return false;

          const shared = c1.filter((w) => c2.includes(w));
          if (remixOrDub.test(lowCand) && shared.length >= 1) return true;
          if (c1[0] === c2[0] && (c1.length === 1 || c2.length === 1 || c1[1] === c2[1])) {
            return true;
          }
          if (shared.length >= 2 && shared.length >= Math.min(c1.length, c2.length) * 0.5) {
            return true;
          }
          return false;
        }

        function isVibeMismatch(candTitle, vibe) {
          if (!candTitle || !vibe || vibe === 'general') return false;
          const low = candTitle.toLowerCase();
          if (vibe === 'haryanvi') {
            const romanceBlocklist = [
              'arijit', 'atif aslam', 'kk', 'mohit chauhan', 'pritam', 'lata mangeshkar',
              'tamasha', 'tum hi ho', 'channa mereya', 'kesariya', 'lo-fi', 'ghazal', 'jagjit'
            ];
            return romanceBlocklist.some((mw) => low.includes(mw));
          }
          if (vibe === 'bhojpuri') {
            const nonBhojpuriBlocklist = [
              'arijit', 'atif aslam', 'kk', 'mohit chauhan', 'pritam', 'lata mangeshkar'
            ];
            return nonBhojpuriBlocklist.some((mw) => low.includes(mw));
          }
          if (vibe === 'bhakti') {
            const partyBlocklist = ['party', 'club', 'drill', 'rap', 'hip hop', 'item song', 'sharab', 'peg', 'daaru'];
            return partyBlocklist.some((mw) => low.includes(mw));
          }
          if (vibe === 'golden_vintage') {
            const modernBlocklist = [
              'arijit', 'badshah', 'ap dhillon', 'pritam', 'shreya ghoshal', 'jubin', 'neha kakkar',
              'tony kakkar', 'raftaar', 'mc stan', 'emiway', 'seedhe maut', 'darshan raval',
              'anuv jain', 'prateek kuhad', 'diljit', 'karan aujla', 'shubh', 'tamasha', 'jab we met',
              'rockstar', 'kabir singh', 'animal', 'brahmastra', 'jawan', 'pathaan', 'pushpa',
              'reels', 'shorts', '2020', '2021', '2022', '2023', '2024', '2025'
            ];
            return modernBlocklist.some((mw) => low.includes(mw));
          }
          if (vibe === 'party_hiphop') {
            const slowBlocklist = ['bhajan', 'aarti', 'ghazal', 'sad version', 'unplugged', 'lata mangeshkar', 'jagjit singh'];
            return slowBlocklist.some((sw) => low.includes(sw));
          }
          return false;
        }

        // Detect Era & Vibe Cluster
        const combinedSeed = `${currentTitle} ${currentArtist}`.toLowerCase();
        let detectedVibe = 'general';
        if (
          combinedSeed.includes('haryanvi') ||
          combinedSeed.includes('masoom sharma') ||
          combinedSeed.includes('dhanda nyoliwala') ||
          combinedSeed.includes('bintu pabra') ||
          combinedSeed.includes('shiva choudhary') ||
          combinedSeed.includes('ajay hooda') ||
          combinedSeed.includes('raju punjabi') ||
          combinedSeed.includes('pranjal dahiya') ||
          combinedSeed.includes('sumit parta') ||
          combinedSeed.includes('amanraj') ||
          combinedSeed.includes('gulzaar chhaniwala') ||
          combinedSeed.includes('mor haryanvi') ||
          combinedSeed.includes('gem tunes haryanvi') ||
          combinedSeed.includes('sarwang') ||
          combinedSeed.includes('sihag') ||
          combinedSeed.includes('nav haryanvi') ||
          combinedSeed.includes('folk station')
        ) {
          detectedVibe = 'haryanvi';
        } else if (
          combinedSeed.includes('bhojpuri') ||
          combinedSeed.includes('pawan singh') ||
          combinedSeed.includes('khesari') ||
          combinedSeed.includes('shilpi raj') ||
          combinedSeed.includes('silpi raj') ||
          combinedSeed.includes('wave music') ||
          combinedSeed.includes('bhojpuriya')
        ) {
          detectedVibe = 'bhojpuri';
        } else if (
          combinedSeed.includes('bhajan') ||
          combinedSeed.includes('aarti') ||
          combinedSeed.includes('chalisa') ||
          combinedSeed.includes('krishna') ||
          combinedSeed.includes('shiva') ||
          combinedSeed.includes('ram ') ||
          combinedSeed.includes('hanuman') ||
          combinedSeed.includes('t-series bhakti')
        ) {
          detectedVibe = 'bhakti';
        } else if (
          combinedSeed.includes('lata') ||
          combinedSeed.includes('rafi') ||
          combinedSeed.includes('mukesh') ||
          combinedSeed.includes('kishore') ||
          combinedSeed.includes('hemant') ||
          combinedSeed.includes('meena kumari') ||
          combinedSeed.includes('shankar jaikishan') ||
          combinedSeed.includes('madan mohan') ||
          combinedSeed.includes('dil ek mandir') ||
          combinedSeed.includes('old hindi') ||
          combinedSeed.includes('purane gane') ||
          combinedSeed.includes('vintage') ||
          combinedSeed.includes('196') ||
          combinedSeed.includes('195') ||
          combinedSeed.includes('197')
        ) {
          detectedVibe = 'golden_vintage';
        } else if (
          combinedSeed.includes('honey singh') ||
          combinedSeed.includes('badshah') ||
          combinedSeed.includes('shubh') ||
          combinedSeed.includes('karan aujla') ||
          combinedSeed.includes('anirudh') ||
          combinedSeed.includes('diljit')
        ) {
          detectedVibe = 'party_hiphop';
        } else if (
          combinedSeed.includes('anuv jain') ||
          combinedSeed.includes('prateek kuhad') ||
          combinedSeed.includes('local train') ||
          combinedSeed.includes('sukoon') ||
          combinedSeed.includes('indie')
        ) {
          detectedVibe = 'indie_sukoon';
        } else if (
          combinedSeed.includes('sidhu') ||
          combinedSeed.includes('moosewala') ||
          combinedSeed.includes('ap dhillon')
        ) {
          detectedVibe = 'punjabi_swag';
        } else if (
          combinedSeed.includes('kumar sanu') ||
          combinedSeed.includes('alka yagnik') ||
          combinedSeed.includes('udit narayan') ||
          combinedSeed.includes('90s')
        ) {
          detectedVibe = 'nostalgia_90s';
        }

        const cleanArtist = currentArtist.replace('youtube music', '').trim();
        const movie = extractMovieName(currentTitle, cleanArtist);

        // Targeted search tracks (Movie soundtrack OR period-matched artist radio)
        const targetedTracks = [];
        if (movie || detectedVibe !== 'general') {
          try {
            let targetedQuery = '';
            if (movie) {
              targetedQuery = `${movie} song audio`;
            } else if (detectedVibe === 'haryanvi') {
              targetedQuery = `${cleanArtist || ''} Haryanvi superhit songs`;
            } else if (detectedVibe === 'bhojpuri') {
              targetedQuery = `${cleanArtist || ''} Bhojpuri superhit songs`;
            } else if (detectedVibe === 'bhakti') {
              targetedQuery = `${cleanArtist || ''} Bhakti Bhajan songs`;
            } else if (detectedVibe === 'golden_vintage') {
              targetedQuery = `${cleanArtist || 'Lata Mangeshkar Mohammed Rafi'} 1960s classic old hindi songs`;
            } else if (detectedVibe === 'party_hiphop') {
              targetedQuery = `${cleanArtist || 'Yo Yo Honey Singh'} Badshah party hit songs`;
            } else if (detectedVibe === 'indie_sukoon') {
              targetedQuery = `${cleanArtist || 'Anuv Jain'} Prateek Kuhad acoustic sukoon songs`;
            } else if (detectedVibe === 'punjabi_swag') {
              targetedQuery = `${cleanArtist || 'Sidhu Moosewala'} Shubh Punjabi songs`;
            } else if (detectedVibe === 'nostalgia_90s') {
              targetedQuery = `${cleanArtist || 'Kumar Sanu'} Alka Yagnik 90s romantic songs`;
            }

            if (targetedQuery) {
              const targetedRes = await fetch('https://www.youtube.com/youtubei/v1/search', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  'User-Agent':
                    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                },
                body: JSON.stringify({
                  context: {
                    client: {
                      clientName: 'WEB',
                      clientVersion: '2.20240101.01.00',
                      hl: 'en',
                      gl: 'IN',
                    },
                  },
                  query: targetedQuery,
                }),
              });

              if (targetedRes.ok) {
                const sData = await targetedRes.json();
                const sContents =
                  sData.contents?.twoColumnSearchResultsRenderer?.primaryContents
                    ?.sectionListRenderer?.contents?.[0]?.itemSectionRenderer
                    ?.contents || [];

                for (const item of sContents) {
                  const vr = item.videoRenderer;
                  if (vr && vr.videoId && vr.videoId !== videoId) {
                    const t = vr.title?.runs?.[0]?.text || '';
                    const dur = vr.lengthText?.simpleText || '';
                    if (!t || isNonMusic(t, dur) || isSameTrack(t, currentTitle)) continue;
                    if (isVibeMismatch(t, detectedVibe)) continue;
                    if (targetedTracks.some((tt) => isSameTrack(tt.title, t))) continue;

                    targetedTracks.push({
                      id: vr.videoId,
                      title: t,
                      artist: vr.ownerText?.runs?.[0]?.text || currentArtist || 'VybZ Audio',
                      thumbnail: `https://img.youtube.com/vi/${vr.videoId}/mqdefault.jpg`,
                    });
                    if (targetedTracks.length >= 8) break;
                  }
                }
              }
            }
          } catch { }
        }

        // Extract YouTube Music Radio Mix tracks (RD<videoId>)
        const mixTracks = [];
        const playlistContents =
          nextData?.contents?.twoColumnWatchNextResults?.playlist?.playlist?.contents || [];
        for (const pItem of playlistContents) {
          const pvr = pItem.playlistPanelVideoRenderer;
          if (!pvr || !pvr.videoId) continue;
          const id = pvr.videoId;
          const title = pvr.title?.simpleText || pvr.title?.runs?.[0]?.text || '';
          const artist =
            pvr.shortBylineText?.runs?.[0]?.text ||
            pvr.longBylineText?.runs?.[0]?.text ||
            'VybZ Audio';
          const duration = pvr.lengthText?.simpleText || pvr.lengthText?.runs?.[0]?.text || '';

          if (!id || id === videoId || id.length !== 11 || !title) continue;
          if (isNonMusic(title, duration)) continue;
          if (isSameTrack(title, currentTitle)) continue;
          if (isVibeMismatch(title, detectedVibe)) continue;
          if (mixTracks.some((mt) => mt.id === id || isSameTrack(mt.title, title))) continue;

          mixTracks.push({
            id,
            title,
            artist,
            duration,
            thumbnail: `https://img.youtube.com/vi/${id}/mqdefault.jpg`,
          });
        }

        const sections =
          nextData?.contents?.twoColumnWatchNextResults?.secondaryResults?.secondaryResults
            ?.results || [];

        const nextRecommendations = [];
        for (const item of sections) {
          let id = '';
          let title = '';
          let artist = 'VybZ Audio';
          let duration = '';

          // Support both modern lockupViewModel and legacy compactVideoRenderer
          if (item.lockupViewModel) {
            const vm = item.lockupViewModel;
            id = vm.contentId || '';
            title = vm.metadata?.lockupMetadataViewModel?.title?.content || '';
            artist =
              vm.metadata?.lockupMetadataViewModel?.metadata?.contentMetadataViewModel
                ?.metadataRows?.[0]?.metadataParts?.[0]?.text?.content || 'VybZ Audio';
            duration = extractDurationFromLockup(vm);
          } else if (item.compactVideoRenderer) {
            const cvr = item.compactVideoRenderer;
            id = cvr.videoId || '';
            title = cvr.title?.simpleText || cvr.title?.runs?.[0]?.text || '';
            artist = cvr.shortBylineText?.runs?.[0]?.text || 'VybZ Audio';
            duration = cvr.lengthText?.simpleText || cvr.lengthText?.runs?.[0]?.text || '';
          }

          if (!id || id === videoId || id.length !== 11) continue;
          if (!title) continue;
          if (isNonMusic(title, duration)) continue;
          if (isSameTrack(title, currentTitle)) continue;
          if (isVibeMismatch(title, detectedVibe)) continue;
          if (mixTracks.some((mt) => isSameTrack(mt.title, title))) continue;
          if (targetedTracks.some((tt) => isSameTrack(tt.title, title))) continue;
          if (nextRecommendations.some((rv) => isSameTrack(rv.title, title))) continue;

          nextRecommendations.push({
            id,
            title,
            artist,
            duration,
            thumbnail: `https://img.youtube.com/vi/${id}/mqdefault.jpg`,
          });
        }

        // Priority: 1. Pure YouTube Music Radio Mix (RD<videoId>), 2. Targeted album/artist, 3. Watch-next fallback
        if (mixTracks.length >= 5) {
          for (const mt of mixTracks) {
            relatedVideos.push(mt);
          }
        } else {
          for (const mt of mixTracks) {
            relatedVideos.push(mt);
          }
          for (const tt of targetedTracks) {
            if (!relatedVideos.some((rv) => rv.id === tt.id || isSameTrack(rv.title, tt.title))) {
              relatedVideos.push(tt);
            }
          }
          for (const nr of nextRecommendations) {
            if (!relatedVideos.some((rv) => rv.id === nr.id || isSameTrack(rv.title, nr.title))) {
              relatedVideos.push(nr);
            }
          }
        }

        const verifiedRelated = await filterEmbeddableVideos(relatedVideos, 20);
        return new Response(JSON.stringify({ results: verifiedRelated }), {
          headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*',
            'Cache-Control': 'public, max-age=3600',
          },
        });
      } catch (err) {
        return new Response(JSON.stringify({ error: String(err) }), {
          status: 500,
          headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*',
          },
        });
      }
    }

    // 3. Static Assets & Direct Universal SPA Routing via Cloudflare Assets
    if (env && env.ASSETS && typeof env.ASSETS.fetch === 'function') {
      const pathname = url.pathname;
      const isApi = pathname.startsWith('/api/');
      const isHtmlRoute =
        pathname === '/' ||
        pathname === '/index.html' ||
        pathname.endsWith('.html');
      const isStaticAsset =
        (pathname.startsWith('/assets/') || pathname.includes('.')) && !isHtmlRoute;

      // A. Static Asset Files (/assets/..., /logo.png, /sw.js, /favicon.ico, etc.)
      if (isStaticAsset) {
        const response = await env.ASSETS.fetch(request);
        const headers = new Headers(response.headers);

        // Cache immutable hashed static assets for 1 year
        if (pathname.startsWith('/assets/')) {
          headers.set('Cache-Control', 'public, max-age=31536000, immutable');
          return new Response(response.body, {
            status: response.status,
            statusText: response.statusText,
            headers,
          });
        }

        // SW, Workbox, and manifest should never be stale
        if (
          pathname.endsWith('sw.js') ||
          pathname.endsWith('registerSW.js') ||
          pathname.endsWith('.webmanifest') ||
          pathname.includes('workbox')
        ) {
          headers.set('Cache-Control', 'private, no-cache, no-store, max-age=0, must-revalidate');
          headers.set('CDN-Cache-Control', 'no-store, no-cache, max-age=0');
          headers.set('Cloudflare-CDN-Cache-Control', 'no-store, no-cache, max-age=0');
          headers.set('Pragma', 'no-cache');
          headers.set('Expires', '0');
        }

        return new Response(response.body, {
          status: response.status,
          statusText: response.statusText,
          headers,
        });
      }

      // B. Universal SPA Clean Routes (/, /vibes, /artists, /top-25, /vibes/chai-tapri, /artist/..., etc.)
      // Always serve index.html directly with 200 OK without relying on 404 fallback or 307 redirect!
      if (!isApi && (request.method === 'GET' || request.method === 'HEAD')) {
        // Enforce single canonical HTTPS origin (http:// and www. -> https://vybzmusic.online)
        // Safe for APK/API because .apk, /api/*, and static assets are already handled above.
        if (url.protocol === 'http:' || url.hostname === 'www.vybzmusic.online') {
          return Response.redirect(`https://vybzmusic.online${url.pathname}${url.search}`, 301);
        }

        // Clean broken sitemap/XML tag URLs (e.g. /artist/lucky-ali%3C/loc%3E) -> 301 to clean URL
        const lowerPath = pathname.toLowerCase();
        if (lowerPath.includes('</loc>') || lowerPath.includes('%3c/loc%3e') || lowerPath.includes('%3c') || lowerPath.includes('<')) {
          const cleanedPath = pathname.replace(/(%3c\/loc%3e|<\/loc>|%3c.*|<.*)/gi, '').replace(/\/+$/, '') || '/';
          return Response.redirect(`https://vybzmusic.online${cleanedPath}`, 301);
        }

        // Enforce clean non-trailing-slash URLs across the entire website (excluding root '/')
        if (pathname === '/index.html') {
          return Response.redirect(`https://vybzmusic.online/${url.search}`, 301);
        }
        if (pathname.length > 1 && pathname.endsWith('/')) {
          const strippedPath = pathname.replace(/\/+$/, '') || '/';
          return Response.redirect(`https://vybzmusic.online${strippedPath}${url.search}`, 301);
        }

        // Redirect common typos & alias routes to canonical URLs (301 Permanent)
        const typoRedirects = {
          '/top25': '/top-25',
          '/app': '/download',
          '/downloads': '/download',
          '/vybz.app': '/download',
          '/vybzmusic.apk': '/download',
          '/vibess': '/vibes',
          '/disclaimer': '/dmca',
        };
        const cleanLower = lowerPath.replace(/\/+$/, '') || '/';
        if (typoRedirects[cleanLower]) {
          return Response.redirect(`https://vybzmusic.online${typoRedirects[cleanLower]}${url.search}`, 301);
        }
        if (cleanLower.startsWith('/vibe/') || cleanLower === '/vibe') {
          const rest = pathname.replace(/^\/vibe/i, '');
          return Response.redirect(`https://vybzmusic.online/vibes${rest}${url.search}`, 301);
        }
        if (cleanLower.startsWith('/vibes/')) {
          const slug = cleanLower.replace('/vibes/', '');
          const mappedWorld = SLUG_TO_WORLD_ID[slug];
          const canonicalSlug = mappedWorld ? WORLD_ID_TO_SLUG[mappedWorld] : null;
          if (canonicalSlug && slug !== canonicalSlug) {
            return Response.redirect(`https://vybzmusic.online/vibes/${canonicalSlug}${url.search}`, 301);
          }
        }

        const indexReq = new Request(new URL('/', request.url), { method: 'GET' });
        const indexRes = await env.ASSETS.fetch(indexReq);
        let html = await indexRes.text();

        const normalizedPath = pathname.length > 1 ? pathname.replace(/\/+$/, '') : '/';
        const canonicalPath =
          normalizedPath === '/' || normalizedPath === '/index.html' ? '/' : normalizedPath;
        const meta = getRouteMetadata(pathname);
        if (meta) {
          html = html
            .replace(/<title>.*?<\/title>/, `<title>${meta.title}</title>`)
            .replace(
              /<meta name="description" content=".*?" \/>/,
              `<meta name="description" content="${meta.description}" />`
            )
            .replace(
              /<meta property="og:title" content=".*?" \/>/,
              `<meta property="og:title" content="${meta.title}" />`
            )
            .replace(
              /<meta property="og:description" content=".*?" \/>/,
              `<meta property="og:description" content="${meta.description}" />`
            )
            .replace(
              /<meta property="og:url" content=".*?" \/>/,
              `<meta property="og:url" content="https://vybzmusic.online${canonicalPath}" />`
            )
            .replace(
              /<meta name="twitter:title" content=".*?" \/>/,
              `<meta name="twitter:title" content="${meta.title}" />`
            )
            .replace(
              /<meta name="twitter:description" content=".*?" \/>/,
              `<meta name="twitter:description" content="${meta.description}" />`
            )
            .replace(
              /<link rel="canonical" href=".*?" \/>/,
              `<link rel="canonical" href="https://vybzmusic.online${canonicalPath}" />`
            )
            .replace(
              /<h1 id="seo-main-h1"[^>]*>.*?<\/h1>/,
              `<h1 id="seo-main-h1" style="font-size:26px;font-weight:800;color:#ffffff;margin:0 0 8px;line-height:1.25;">${meta.title}</h1>`
            )
            .replace(
              /<p id="seo-main-desc"[^>]*>[\s\S]*?<\/p>/,
              `<p id="seo-main-desc" style="font-size:14px;color:rgba(255,255,255,0.75);margin:0;">${meta.description}</p>`
            );

          const routeBodyHtml = getRouteBodyHtml(canonicalPath, meta);
          if (routeBodyHtml) {
            html = html.replace(/<main id="seo-main-body">[\s\S]*?<\/main>/, routeBodyHtml);
          }
        }

        // Prevent indexing of personal localStorage-only pages and unknown/garbage URLs
        if (canonicalPath === '/playlists' || canonicalPath === '/liked' || (meta && meta.isUnknown)) {
          html = html.replace('</head>', '<meta name="robots" content="noindex, follow" />\n</head>');
        }

        if (canonicalPath.startsWith('/artist/') && meta && !meta.isUnknown) {
          const artId = canonicalPath.replace('/artist/', '').trim();
          const artist = ARTISTS_CATALOG.find((a) => a.id === artId);
          if (artist) {
            const { uniqueAlbums, totalMinutes, top5Titles } = getArtistSeoData(artist);
            const artistSchema = `<script type="application/ld+json">
${JSON.stringify({
  '@context': 'https://schema.org',
  '@type': 'MusicGroup',
  name: artist.name,
  description: `${artist.tagline}. Stream ${artist.topTracks.length} verified hit songs (${totalMinutes} mins) free without ads on VybZ Music.`,
  url: `https://vybzmusic.online${canonicalPath}`,
  image: `https://vybzmusic.online${artist.avatar}`,
  track: {
    '@type': 'ItemList',
    numberOfItems: artist.topTracks.length,
    itemListElement: artist.topTracks.map((t, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      item: {
        '@type': 'MusicRecording',
        name: t.title,
        byArtist: { '@type': 'MusicGroup', name: artist.name },
        ...(t.album ? { inAlbum: { '@type': 'MusicAlbum', name: t.album } } : {}),
        ...(t.duration ? { duration: toIsoDuration(t.duration) } : {}),
      },
    })),
  },
})}
</script>
<script type="application/ld+json">
${JSON.stringify({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: `What are the most popular songs by ${artist.name}?`,
      acceptedAnswer: {
        '@type': 'Answer',
        text: `Top verified hit songs by ${artist.name} on VybZ Music include ${top5Titles.join(', ')}${uniqueAlbums.length > 0 ? `, from soundtracks like ${uniqueAlbums.slice(0, 3).join(', ')}` : ''}.`,
      },
    },
    {
      '@type': 'Question',
      name: `How can I listen to ${artist.name} songs online free without ads or login?`,
      acceptedAnswer: {
        '@type': 'Answer',
        text: `You can stream all ${artist.topTracks.length} curated ${artist.name} hits 100% ad-free without creating an account on VybZ Music Web or the Android APK.`,
      },
    },
    {
      '@type': 'Question',
      name: `How long is the ${artist.name} curated playlist on VybZ Music?`,
      acceptedAnswer: {
        '@type': 'Answer',
        text: `The ${artist.name} hits collection features ${artist.topTracks.length} songs with approximately ${totalMinutes} minutes of continuous ad-free listening.`,
      },
    },
  ],
})}
</script>
</head>`;
            html = html.replace('</head>', artistSchema);
          }
        }

        if (canonicalPath.startsWith('/vibes/') && meta && !meta.isUnknown) {
          const vibeSchema = `<script type="application/ld+json">
${JSON.stringify({
  '@context': 'https://schema.org',
  '@type': 'MusicPlaylist',
  name: meta.title,
  description: meta.description,
  url: `https://vybzmusic.online${canonicalPath}`,
  numTracks: 25,
  inLanguage: 'hi-IN',
})}
</script>
</head>`;
          html = html.replace('</head>', vibeSchema);
        }

        if (canonicalPath === '/download' || canonicalPath === '/app') {
          const downloadSchema = `<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  "name": "VybZ Music",
  "operatingSystem": "Android",
  "applicationCategory": "MusicApplication",
  "fileSize": "10.2MB",
  "softwareVersion": "3.5.2",
  "downloadUrl": "https://vybzmusic.online/vybz.apk",
  "offers": {
    "@type": "Offer",
    "price": "0",
    "priceCurrency": "INR"
  },
  "aggregateRating": {
    "@type": "AggregateRating",
    "ratingValue": "4.9",
    "ratingCount": "1250"
  }
}
</script>
</head>`;
          html = html.replace('</head>', downloadSchema);
        }

        const h = new Headers(indexRes.headers);
        h.set('Content-Type', 'text/html; charset=utf-8');
        const isPrivateOrNoIndex =
          canonicalPath === '/playlists' ||
          canonicalPath === '/liked' ||
          Boolean(meta && meta.isUnknown);
        if (isPrivateOrNoIndex) {
          h.set('Cache-Control', 'private, no-cache, no-store, max-age=0, must-revalidate');
          h.set('CDN-Cache-Control', 'no-store, no-cache, max-age=0');
          h.set('Cloudflare-CDN-Cache-Control', 'no-store, no-cache, max-age=0');
          h.set('Pragma', 'no-cache');
          h.set('Expires', '0');
        } else {
          h.set('Cache-Control', 'public, max-age=300, stale-while-revalidate=3600');
          h.delete('Pragma');
          h.delete('Expires');
        }
        return new Response(request.method === 'HEAD' ? null : html, {
          status: meta && meta.isUnknown ? 404 : 200,
          headers: h,
        });
      }

      return env.ASSETS.fetch(request);
    }

    return fetch(request);
  },
};
