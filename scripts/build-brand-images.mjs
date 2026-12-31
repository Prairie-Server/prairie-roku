// Renders the channel poster (home screen icon), splash screens and loading
// animation layers in src/images/ from the Prairie mark (src/images/prairie-mark.png, the same
// mark the Tizen/webOS client uses). The PNGs are committed; run
// `npm run brand-images` only after changing the mark or the layout.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { Resvg } from "@resvg/resvg-js";

const imagesDir = path.resolve("src/images");
const mark = readFileSync(path.join(imagesDir, "prairie-mark.png")).toString("base64");
const BG = "#141820";
const INK = "#F3EFE6";

// The mark with rounded corners above the "Prairie" wordmark, centred in
// a width × height canvas. markSize and fontSize are in canvas pixels.
function brandSvg(width, height, markSize, fontSize) {
  const radius = Math.round(markSize * 0.2);
  const gap = Math.round(fontSize * 0.45);
  const blockHeight = markSize + gap + fontSize;
  const markX = Math.round((width - markSize) / 2);
  const markY = Math.round((height - blockHeight) / 2);
  const textY = markY + markSize + gap + Math.round(fontSize * 0.8);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs><clipPath id="r"><rect x="${markX}" y="${markY}" width="${markSize}" height="${markSize}" rx="${radius}"/></clipPath></defs>
  <rect width="${width}" height="${height}" fill="${BG}"/>
  <image x="${markX}" y="${markY}" width="${markSize}" height="${markSize}" clip-path="url(#r)" href="data:image/png;base64,${mark}"/>
  <text x="${width / 2}" y="${textY}" text-anchor="middle" fill="${INK}" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-weight="700" font-size="${fontSize}">Prairie</text>
</svg>`;
}

// Home screen tile: the mark's own scene, full bleed and drawn as vectors so
// it stays sharp at any size: a dusk sky fading to amber, a translucent play
// triangle, rolling teal hills, and "Prairie" in Fraunces on the hills.
function tileSvg(width, height) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 540 405">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#9FBCD6"/>
      <stop offset="0.38" stop-color="#E7C29A"/>
      <stop offset="0.66" stop-color="#F5A53A"/>
      <stop offset="1" stop-color="#F08C2A"/>
    </linearGradient>
    <linearGradient id="hillBack" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#147A6B"/>
      <stop offset="1" stop-color="#0E6458"/>
    </linearGradient>
    <linearGradient id="hillFront" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#0F6B5E"/>
      <stop offset="1" stop-color="#0A4F46"/>
    </linearGradient>
  </defs>
  <rect width="540" height="405" fill="url(#sky)"/>
  <path d="M232 92 L322 147 L232 202 Z" fill="#FFFFFF" fill-opacity="0.38" stroke="#FFFFFF" stroke-opacity="0.38" stroke-width="16" stroke-linejoin="round"/>
  <path d="M0 238 C 90 206, 170 212, 260 236 S 430 260, 540 222 L540 405 L0 405 Z" fill="url(#hillBack)"/>
  <path d="M0 278 C 110 250, 210 256, 300 276 S 460 292, 540 266 L540 405 L0 405 Z" fill="url(#hillFront)"/>
  <text x="270" y="364" text-anchor="middle" fill="${INK}" font-family="Fraunces" font-size="72">Prairie</text>
</svg>`;
}

const TILES = [
  // Home screen tile (manifest mm_icon_focus_fhd / mm_icon_focus_hd).
  { file: "channel-poster_fhd.png", width: 540, height: 405 },
  { file: "channel-poster_hd.png", width: 290, height: 218 },
];
const fraunces = path.resolve("src/fonts/Fraunces-Regular.ttf");
for (const tile of TILES) {
  const png = new Resvg(tileSvg(tile.width, tile.height), {
    fitTo: { mode: "width", value: tile.width },
    font: { fontFiles: [fraunces], loadSystemFonts: false, defaultFontFamily: "Fraunces" },
  })
    .render()
    .asPng();
  writeFileSync(path.join(imagesDir, tile.file), png);
  console.log(`Wrote ${tile.file} (${tile.width}x${tile.height})`);
}

// The loading animation (components/RisingSun.xml): the web app's icon as three
// layers, so the sun can rise behind the hills. All share one 1024-unit canvas.
const HILLS =
  "M0 686 C110 645 210 619 308 619 C380 619 435 636 486 650 C600 636 650 662 758 707 C860 680 910 690 1024 727 V1024 H0Z";
const LOADING_LAYERS = {
  sky: `<rect width="1024" height="1024" rx="204.8" fill="url(#sky)"/>`,
  sun: `<path d="M430 448 a18 18 0 0 1 28 -15 L606 536 a19 19 0 0 1 0 32 L458 671 a18 18 0 0 1 -28 -15Z" fill="#FFFFFF" fill-opacity="0.72"/>`,
  hills: `<path d="${HILLS}" fill="#0A605D" clip-path="url(#corners)"/>`,
};
mkdirSync(path.join(imagesDir, "loading"), { recursive: true });
for (const [name, art] of Object.entries(LOADING_LAYERS)) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="144" height="144" viewBox="0 0 1024 1024">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#9FC6E3"/>
      <stop offset="0.2" stop-color="#B5C7CF"/>
      <stop offset="0.36" stop-color="#D8C09A"/>
      <stop offset="0.5" stop-color="#F4B058"/>
      <stop offset="0.66" stop-color="#FFA420"/>
    </linearGradient>
    <clipPath id="corners"><rect width="1024" height="1024" rx="204.8"/></clipPath>
  </defs>
  ${art}
</svg>`;
  writeFileSync(path.join(imagesDir, "loading", `${name}.png`), new Resvg(svg).render().asPng());
  console.log(`Wrote loading/${name}.png (144x144)`);
}

const OUTPUTS = [
  // Splash screens.
  { file: "splash-screen_fhd.png", width: 1920, height: 1080, mark: 280, font: 96 },
  { file: "splash-screen_hd.png", width: 1280, height: 720, mark: 188, font: 64 },
  { file: "splash-screen_sd.png", width: 720, height: 480, mark: 124, font: 42 },
];

for (const out of OUTPUTS) {
  const svg = brandSvg(out.width, out.height, out.mark, out.font);
  const png = new Resvg(svg, { font: { loadSystemFonts: true } }).render().asPng();
  writeFileSync(path.join(imagesDir, out.file), png);
  console.log(`Wrote ${out.file} (${out.width}x${out.height})`);
}
