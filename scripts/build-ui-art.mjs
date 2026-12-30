// Renders the UI art SceneGraph cannot draw itself (rounded corners,
// gradients, soft shadows) into src/images/ui/, matching the Tizen/webOS
// Prairie theme (prairie_theme.dart) at 1.5x for the 1920x1080 Roku canvas.
//
// Stretchable shapes are Roku 9-patch PNGs (*.9.png): a 1 px border whose
// black top/left pixels mark the rows and columns that stretch. They are white
// so screens tint them with Poster.blendColor.
//
// The PNGs are committed; run `npm run ui-art` only after changing this file.
import { mkdirSync, writeFileSync, rmSync } from "node:fs";
import path from "node:path";
import { Resvg } from "@resvg/resvg-js";

const outDir = path.resolve("src/images/ui");
rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });

function write(name, svg) {
  writeFileSync(path.join(outDir, name), new Resvg(svg).render().asPng());
}

// A 9-patch: `body(x, y, w, h)` draws the shape inside the 1 px border, and
// the stretch band is the `band` px square in the middle of each axis.
function ninePatch(name, size, body, band = 2) {
  const full = size + 2;
  const start = 1 + Math.floor((size - band) / 2);
  write(
    name,
    `<svg xmlns="http://www.w3.org/2000/svg" width="${full}" height="${full}">
  ${body(1, 1, size, size)}
  <rect x="${start}" y="0" width="${band}" height="1" fill="#000" shape-rendering="crispEdges"/>
  <rect x="0" y="${start}" width="1" height="${band}" fill="#000" shape-rendering="crispEdges"/>
</svg>`,
  );
}

// Rounded fill and a focus outline (stroke inside the shape) per radius.
// 24 = cards (16 x 1.5), 21 = landscape cards and hero buttons (14 x 1.5),
// 15 = nav tabs (10 x 1.5).
for (const radius of [24, 21, 15]) {
  const size = radius * 2 + 2;
  ninePatch(
    `fill-r${radius}.9.png`,
    size,
    (x, y, w, h) =>
      `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${radius}" fill="#fff"/>`,
  );
  ninePatch(
    `outline-r${radius}.9.png`,
    size,
    (x, y, w, h) =>
      `<rect x="${x + 2.25}" y="${y + 2.25}" width="${w - 4.5}" height="${h - 4.5}" rx="${radius - 2.25}" fill="none" stroke="#fff" stroke-width="4.5"/>`,
  );
  // A hairline border (1 x 1.5) for idle rows and chips.
  ninePatch(
    `hairline-r${radius}.9.png`,
    size,
    (x, y, w, h) =>
      `<rect x="${x + 0.75}" y="${y + 0.75}" width="${w - 1.5}" height="${h - 1.5}" rx="${radius - 0.75}" fill="none" stroke="#fff" stroke-width="1.5"/>`,
  );
}

// Card focus shadow: black 55%, blur 28 x 1.5 (sigma ~ blur / 2), drawn as a
// 9-patch the card's size plus PAD on each side; the screen offsets it 18 px down.
const PAD = 64;
{
  const radius = 24;
  const core = radius * 2 + 2;
  const size = core + PAD * 2;
  ninePatch(
    "shadow-r24.9.png",
    size,
    (
      x,
      y,
    ) => `<defs><filter id="b" x="-1" y="-1" width="3" height="3"><feGaussianBlur stdDeviation="21"/></filter></defs>
  <rect x="${x + PAD}" y="${y + PAD}" width="${core}" height="${core}" rx="${radius}" fill="#000" fill-opacity="0.55" filter="url(#b)"/>`,
  );
}

// Art masks: the card's art keeps the card's top corners round (the caption
// sits below inside the card). MaskGroup uses the mask's alpha.
function topRounded(name, w, h, r) {
  write(
    name,
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
  <path d="M0 ${r} A${r} ${r} 0 0 1 ${r} 0 H${w - r} A${r} ${r} 0 0 1 ${w} ${r} V${h} H0 Z" fill="#fff"/>
</svg>`,
  );
}
topRounded("mask-poster.png", 210, 315, 24);
// The nav bar's brand mark: 60 px with 15 px corners (40 / 10 x 1.5).
write(
  "mask-mark.png",
  `<svg xmlns="http://www.w3.org/2000/svg" width="60" height="60"><rect width="60" height="60" rx="15" fill="#fff"/></svg>`,
);
topRounded("mask-landscape.png", 420, 236, 21);

// Item detail: poster (160 x 240, 14 px corners) and episode stills (12 px
// corners) are rounded all round.
function rounded(name, w, h, r) {
  write(
    name,
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="${w}" height="${h}" rx="${r}" fill="#fff"/></svg>`,
  );
}
rounded("mask-detail-poster.png", 240, 360, 21);
rounded("mask-still.png", 360, 203, 18);

// Item detail backdrop scrim (item_detail_screen.dart _Hero): left to right
// #0A0C10 at 0.92 / 0.55 / 0.25; no bottom fade.
write(
  "detail-shade.png",
  `<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="8">
  <defs><linearGradient id="g" x1="0" x2="1" y1="0" y2="0">
    <stop offset="0.18" stop-color="#0A0C10" stop-opacity="0.92"/>
    <stop offset="0.55" stop-color="#0A0C10" stop-opacity="0.55"/>
    <stop offset="1" stop-color="#0A0C10" stop-opacity="0.25"/>
  </linearGradient></defs>
  <rect width="1920" height="8" fill="url(#g)"/>
</svg>`,
);

// Fully transparent: the background of a TextEditBox drawn over our own fill.
write("clear.png", `<svg xmlns="http://www.w3.org/2000/svg" width="4" height="4"></svg>`);
// A transparent 72 px 9-patch for TextEditBox.backgroundUri: the box takes its
// height and text position from its background, so a 4 px image put the
// hint text outside the field.
ninePatch("clear-field.9.png", 72, () => "");

// Hero shades (home_hero.dart): left-to-right and bottom-to-top #0A0C10.
write(
  "hero-shade-left.png",
  `<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="8">
  <defs><linearGradient id="g" x1="0" x2="1" y1="0" y2="0">
    <stop offset="0.12" stop-color="#0A0C10" stop-opacity="0.92"/>
    <stop offset="0.52" stop-color="#0A0C10" stop-opacity="0.45"/>
    <stop offset="0.78" stop-color="#0A0C10" stop-opacity="0"/>
  </linearGradient></defs>
  <rect width="1920" height="8" fill="url(#g)"/>
</svg>`,
);
write(
  "hero-shade-bottom.png",
  `<svg xmlns="http://www.w3.org/2000/svg" width="8" height="600">
  <defs><linearGradient id="g" x1="0" x2="0" y1="1" y2="0">
    <stop offset="0.08" stop-color="#0A0C10" stop-opacity="0.95"/>
    <stop offset="0.48" stop-color="#0A0C10" stop-opacity="0.35"/>
    <stop offset="0.72" stop-color="#0A0C10" stop-opacity="0"/>
  </linearGradient></defs>
  <rect width="8" height="600" fill="url(#g)"/>
</svg>`,
);

// Page background (PrairieBackground): a diagonal dusk gradient with an amber
// glow top-left and a blue glow top-right.
write(
  "page-bg.png",
  `<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080">
  <defs>
    <linearGradient id="base" x1="0.15" y1="0" x2="0.85" y2="1">
      <stop offset="0" stop-color="#10151C"/>
      <stop offset="0.42" stop-color="#141820"/>
      <stop offset="1" stop-color="#0F1319"/>
    </linearGradient>
    <radialGradient id="amber" cx="0.12" cy="-0.1" r="0.9" gradientTransform="scale(1 1.78)">
      <stop offset="0" stop-color="#E0A84A" stop-opacity="0.16"/>
      <stop offset="1" stop-color="#E0A84A" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="blue" cx="0.88" cy="0.045" r="0.75" gradientTransform="scale(1 1.78)">
      <stop offset="0" stop-color="#466EA0" stop-opacity="0.22"/>
      <stop offset="1" stop-color="#466EA0" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1920" height="1080" fill="url(#base)"/>
  <rect width="1920" height="1080" fill="url(#amber)"/>
  <rect width="1920" height="1080" fill="url(#blue)"/>
</svg>`,
);

console.log(`Wrote UI art to ${outDir}`);
