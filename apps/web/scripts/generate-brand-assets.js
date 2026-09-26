/**
 * Generates every brand asset from the mountain mark:
 *   src/app/icon.svg, src/app/apple-icon.png, src/app/favicon.ico,
 *   public/icons/icon-192.png, icon-512.png, maskable-512.png,
 *   public/og-default.jpg (1200×630 social card).
 *
 *   node scripts/generate-brand-assets.js
 *
 * The social card renders text with Montserrat / Playfair Display when they are
 * installed or listed in FONTCONFIG_FILE; otherwise a system font is used.
 */
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const root = path.join(__dirname, '..');
const NAVY = '#19284D';
const NAVY_DEEP = '#0A1226';
const ORANGE = '#FF5B00';

// 32×32 mountain mark: snow-capped peak with an orange companion peak.
const MARK_PATHS = `
  <path d="M9.9 14.1 L11.6 13 L13 14.6 L14.4 13 L16.1 14.1 L22.5 25.5 L3.5 25.5 Z" fill="#C4CEE3"/>
  <path d="M13 8.5 L16.1 14.1 L14.4 13 L13 14.6 L11.6 13 L9.9 14.1 Z" fill="#FFFFFF"/>
  <path d="M14.5 25.5 L21.25 13.5 L28.5 25.5 Z" fill="${ORANGE}"/>`;

/** The mark on a navy square. `inset` shrinks the artwork (maskable safe zone). */
function markSvg(size, inset = 0) {
  const scale = (size * (1 - inset * 2)) / 32;
  const offset = size * inset;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <rect width="${size}" height="${size}" fill="${NAVY}"/>
  <g transform="translate(${offset} ${offset}) scale(${scale})">${MARK_PATHS}</g>
</svg>`;
}

/** PNG-in-ICO container (supported by every browser that still asks for favicon.ico). */
function buildIco(pngs) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(pngs.length, 4);
  const entries = [];
  let offset = 6 + 16 * pngs.length;
  for (const { size, data } of pngs) {
    const e = Buffer.alloc(16);
    e.writeUInt8(size >= 256 ? 0 : size, 0);
    e.writeUInt8(size >= 256 ? 0 : size, 1);
    e.writeUInt8(0, 2);
    e.writeUInt8(0, 3);
    e.writeUInt16LE(1, 4);
    e.writeUInt16LE(32, 6);
    e.writeUInt32LE(data.length, 8);
    e.writeUInt32LE(offset, 12);
    offset += data.length;
    entries.push(e);
  }
  return Buffer.concat([header, ...entries, ...pngs.map((p) => p.data)]);
}

async function png(svg, size) {
  return sharp(Buffer.from(svg)).resize(size, size).png({ compressionLevel: 9 }).toBuffer();
}

async function socialCard() {
  const W = 1200;
  const H = 630;
  const photo = await sharp(path.join(root, 'src/assets/photos/annapurna-sunset.jpg'))
    .resize(W, H, { fit: 'cover', position: 'attention' })
    .toBuffer();

  const overlay = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <defs>
    <linearGradient id="fade" x1="0" x2="1" y1="0" y2="0">
      <stop offset="0" stop-color="${NAVY_DEEP}" stop-opacity="0.94"/>
      <stop offset="0.55" stop-color="${NAVY_DEEP}" stop-opacity="0.55"/>
      <stop offset="1" stop-color="${NAVY_DEEP}" stop-opacity="0.05"/>
    </linearGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#fade)"/>
  <g transform="translate(72 64) scale(2)">
    <rect width="32" height="32" fill="${NAVY}"/>${MARK_PATHS}
  </g>
  <text x="152" y="113" font-family="Montserrat" font-weight="800" font-size="34" fill="#FFFFFF" letter-spacing="-0.5">Yatra<tspan fill="${ORANGE}">Nepal</tspan></text>
  <text x="72" y="318" font-family="Montserrat" font-weight="800" font-size="74" fill="#FFFFFF" letter-spacing="-2">Treks, tours &amp; the</text>
  <text x="72" y="408" font-family="Playfair Display" font-style="italic" font-weight="600" font-size="92" fill="${ORANGE}">Himalaya.</text>
  <rect x="72" y="462" width="64" height="4" fill="${ORANGE}"/>
  <text x="72" y="520" font-family="Montserrat" font-weight="600" font-size="26" fill="#E3E8F3">Verified local operators · Fair dual pricing · Secure payments</text>
</svg>`;

  return sharp(photo)
    .composite([{ input: Buffer.from(overlay) }])
    .jpeg({ quality: 84, progressive: true, mozjpeg: true })
    .toBuffer();
}

async function main() {
  const iconsDir = path.join(root, 'public/icons');
  fs.mkdirSync(iconsDir, { recursive: true });

  fs.writeFileSync(path.join(root, 'src/app/icon.svg'), markSvg(32));
  fs.writeFileSync(path.join(root, 'src/app/apple-icon.png'), await png(markSvg(180, 0.08), 180));
  fs.writeFileSync(
    path.join(root, 'src/app/favicon.ico'),
    buildIco(await Promise.all([16, 32, 48].map(async (size) => ({ size, data: await png(markSvg(size), size) })))),
  );
  fs.writeFileSync(path.join(iconsDir, 'icon-192.png'), await png(markSvg(192, 0.06), 192));
  fs.writeFileSync(path.join(iconsDir, 'icon-512.png'), await png(markSvg(512, 0.06), 512));
  // Maskable icons are cropped to a circle by some launchers: keep the art in the middle 80%.
  fs.writeFileSync(path.join(iconsDir, 'maskable-512.png'), await png(markSvg(512, 0.18), 512));
  fs.writeFileSync(path.join(root, 'public/og-default.jpg'), await socialCard());

  console.log('Brand assets written.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
