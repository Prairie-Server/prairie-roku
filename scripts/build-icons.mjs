// Renders the button icons in src/images/icons/ from Lucide (ISC license,
// https://lucide.dev). Roku's system fonts have no symbol glyphs, so button
// icons are white PNGs that the app tints with Poster.blendColor.
//
// The PNGs are committed; run `npm run icons` only after changing ICONS.
import { readFileSync, mkdirSync, writeFileSync, readdirSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { Resvg } from "@resvg/resvg-js";

const require = createRequire(import.meta.url);
const lucideDir = path.join(path.dirname(require.resolve("lucide-static/package.json")), "icons");
const outDir = path.resolve("src/images/icons");
const SIZE = 48;

// Name in the app → Lucide icon name.
const ICONS = {
  add: "plus",
  advanced: "sliders-horizontal",
  "arrow-left": "arrow-left",
  "arrow-right": "arrow-right",
  auto: "sparkles",
  "box-set": "library",
  changelog: "file-text",
  "chevron-right": "chevron-right",
  check: "circle-check",
  direct: "zap",
  "load-more": "list-plus",
  "profile-auto": "user-check",
  "profile-every": "users",
  play: "play",
  protocol: "globe",
  "qr-code": "qr-code",
  refresh: "refresh-cw",
  close: "x",
  remove: "trash-2",
  save: "save",
  scan: "radar",
  search: "search",
  server: "server",
  "sign-in": "log-in",
  film: "film",
  folder: "folder-open",
  heart: "heart",
  home: "house",
  calendar: "calendar-days",
  "for-you": "sparkles",
  discover: "compass",
  "live-tv": "radio-tower",
  movies: "clapperboard",
  series: "tv",
  music: "music",
  audiobooks: "headphones",
  lock: "lock",
  // Player control row (player_controls.dart): episodes, skips and tools.
  pause: "pause",
  "skip-back": "skip-back",
  "skip-forward": "skip-forward",
  "back-10": "rotate-ccw",
  "forward-10": "rotate-cw",
  audio: "audio-lines",
  subtitles: "captions",
  quality: "gauge",
  sleep: "moon",
  stats: "chart-column",
  // Item detail actions (item_detail_screen.dart).
  bookmark: "bookmark",
  "collection-add": "list-plus",
  "start-over": "rotate-ccw",
  version: "layers",
  person: "user",
  star: "star",
  tick: "check",
  transcode: "cpu",
};

rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });
for (const [name, lucide] of Object.entries(ICONS)) {
  const svg = readFileSync(path.join(lucideDir, `${lucide}.svg`), "utf8")
    .replace(/stroke="currentColor"/g, 'stroke="#FFFFFF"')
    .replace(/stroke-width="2"/g, 'stroke-width="2.25"');
  const png = new Resvg(svg, { fitTo: { mode: "width", value: SIZE } }).render().asPng();
  writeFileSync(path.join(outDir, `${name}.png`), png);
}
// State pairs for icon buttons (Watched, Rate): an empty ring beside
// circle-check, and a filled star beside the outline star.
for (const [name, lucide, filled] of [
  ["ring", "circle", false],
  ["star-filled", "star", true],
  ["heart-filled", "heart", true],
  ["bookmark-filled", "bookmark", true],
]) {
  let svg = readFileSync(path.join(lucideDir, `${lucide}.svg`), "utf8")
    .replace(/stroke="currentColor"/g, 'stroke="#FFFFFF"')
    .replace(/stroke-width="2"/g, 'stroke-width="2.25"');
  if (filled) svg = svg.replace(/fill="none"/g, 'fill="#FFFFFF"');
  writeFileSync(
    path.join(outDir, `${name}.png`),
    new Resvg(svg, { fitTo: { mode: "width", value: SIZE } }).render().asPng(),
  );
}
// A filled white circle: profile avatars' background (tinted) and the mask
// that crops a profile picture round. Roku has no circle primitive.
const circle = `<svg xmlns="http://www.w3.org/2000/svg" width="192" height="192"><circle cx="96" cy="96" r="96" fill="#FFFFFF"/></svg>`;
writeFileSync(path.join(outDir, "circle.png"), new Resvg(circle).render().asPng());
writeFileSync(
  path.join(outDir, "LICENSE.txt"),
  readFileSync(path.join(path.dirname(lucideDir), "LICENSE"), "utf8"),
);
console.log(`Wrote ${readdirSync(outDir).length - 1} icons to ${outDir}`);
