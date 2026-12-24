import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const WORLD_SLUGS = {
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

// 1. Read worlds.ts dynamically
const worldsContent = fs.readFileSync(path.join(rootDir, 'src/data/worlds.ts'), 'utf8');
const worldMatches = [...worldsContent.matchAll(/["']?id["']?:\s*['"]([a-zA-Z0-9_-]+)['"],\s*["']?name["']?:\s*['"]([^'"]+)['"]/g)];
const worlds = worldMatches.map((m) => ({
  id: m[1],
  slug: WORLD_SLUGS[m[1]] || m[1].replace(/_/g, '-'),
  name: m[2],
}));

// 2. Read artistsData.ts dynamically
const artistsContent = fs.readFileSync(path.join(rootDir, 'src/data/artistsData.ts'), 'utf8');
const artistMatches = [...artistsContent.matchAll(/"id":\s*"([^"]+)",\s*"name":\s*"([^"]+)"/g)];
const artists = artistMatches.map((m) => ({
  id: m[1],
  name: m[2],
}));

console.log(`[Sitemap Generator] Found ${worlds.length} Vibe Stations and ${artists.length} Artists.`);

const today = new Date().toISOString().split('T')[0];
const STATIC_CURATED_DATE = '2026-12-01';
const MOODS_RELEASE_DATE = '2026-12-24';

let xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <!-- Core Main App Pages -->
  <url>
    <loc>https://vybzmusic.online/</loc>
    <lastmod>${today}</lastmod>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>https://vybzmusic.online/top-25</loc>
    <lastmod>${today}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.95</priority>
  </url>
  <url>
    <loc>https://vybzmusic.online/download</loc>
    <lastmod>${MOODS_RELEASE_DATE}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.95</priority>
  </url>
  <url>
    <loc>https://vybzmusic.online/vibes</loc>
    <lastmod>${STATIC_CURATED_DATE}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.9</priority>
  </url>
  <url>
    <loc>https://vybzmusic.online/moods</loc>
    <lastmod>${MOODS_RELEASE_DATE}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.9</priority>
  </url>
  <url>
    <loc>https://vybzmusic.online/artists</loc>
    <lastmod>${STATIC_CURATED_DATE}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.9</priority>
  </url>
  <url>
    <loc>https://vybzmusic.online/about</loc>
    <lastmod>${STATIC_CURATED_DATE}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.8</priority>
  </url>
  <url>
    <loc>https://vybzmusic.online/faq</loc>
    <lastmod>${STATIC_CURATED_DATE}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.8</priority>
  </url>
  <url>
    <loc>https://vybzmusic.online/privacy</loc>
    <lastmod>${STATIC_CURATED_DATE}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.7</priority>
  </url>
  <url>
    <loc>https://vybzmusic.online/terms</loc>
    <lastmod>${STATIC_CURATED_DATE}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.7</priority>
  </url>
  <url>
    <loc>https://vybzmusic.online/dmca</loc>
    <lastmod>${STATIC_CURATED_DATE}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.7</priority>
  </url>

  <!-- Dedicated Mood Filter Pages -->
`;

const MOOD_SLUGS = ['romance', 'heartbreak', 'lofi', 'long-drive', 'ghazal', 'party', 'attitude', '90s', 'sufi', 'bhakti'];
for (const slug of MOOD_SLUGS) {
  xml += `  <url>
    <loc>https://vybzmusic.online/moods/${slug}</loc>
    <lastmod>${MOODS_RELEASE_DATE}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.85</priority>
  </url>\n`;
}

xml += `\n  <!-- Curated Mood & Vibe Stations (Auto-synced from worlds.ts) -->\n`;

for (const w of worlds) {
  xml += `  <url>
    <loc>https://vybzmusic.online/vibes/${w.slug}</loc>
    <lastmod>${STATIC_CURATED_DATE}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.85</priority>
  </url>\n`;
}

xml += `\n  <!-- Popular Artists (Auto-synced from artistsData.ts) -->\n`;

for (const a of artists) {
  xml += `  <url>
    <loc>https://vybzmusic.online/artist/${a.id}</loc>
    <lastmod>${STATIC_CURATED_DATE}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>\n`;
}

xml += `</urlset>\n`;

const sitemapPath = path.join(rootDir, 'public/sitemap.xml');
fs.writeFileSync(sitemapPath, xml);
const totalUrls = (xml.match(/<loc>/g) || []).length;
console.log(`[Sitemap Generator] Successfully generated ${sitemapPath} with ${totalUrls} URLs!`);

// Sync unique webBuildId across Vite bundle and Cloudflare Worker for 1-click OTA refresh
const webBuildId = String(Date.now());
const buildInfoPath = path.join(rootDir, 'src/generatedBuildInfo.ts');
fs.writeFileSync(
  buildInfoPath,
  `// Auto-generated on build by scripts/generate-sitemap.js\nexport const VYBZ_WEB_BUILD_ID: string = '${webBuildId}';\n`
);

const workerPath = path.join(rootDir, 'worker.js');
if (fs.existsSync(workerPath)) {
  const workerSrc = fs.readFileSync(workerPath, 'utf8');
  const updatedWorker = workerSrc.replace(/webBuildId:\s*'[^']*'/, `webBuildId: '${webBuildId}'`);
  if (updatedWorker !== workerSrc) {
    fs.writeFileSync(workerPath, updatedWorker);
  }
}
console.log(`[OTA Build ID] Synced webBuildId=${webBuildId}`);

