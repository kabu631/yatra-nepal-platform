const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const iconsDir = path.join(__dirname, '..', 'public', 'icons');
if (!fs.existsSync(iconsDir)) {
  fs.mkdirSync(iconsDir, { recursive: true });
}

function generateSvg(size, isMaskable = false) {
  const padding = isMaskable ? Math.round(size * 0.2) : Math.round(size * 0.1);
  const bgRadius = isMaskable ? 0 : Math.round(size * 0.15);
  
  return `
<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg">
  <rect width="${size}" height="${size}" rx="${bgRadius}" fill="#19284D" />
  <g transform="translate(${padding}, ${padding}) scale(${(size - padding * 2) / 24})">
    <path fill="#FF5B00" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" stroke="#FF5B00" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    <path fill="none" stroke="#FFFFFF" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" d="M3 17l6-6 4 4 8-8"/>
  </g>
</svg>`;
}

async function buildIcons() {
  const icon192Svg = Buffer.from(generateSvg(192));
  await sharp(icon192Svg).png().toFile(path.join(iconsDir, 'icon-192.png'));

  const icon512Svg = Buffer.from(generateSvg(512));
  await sharp(icon512Svg).png().toFile(path.join(iconsDir, 'icon-512.png'));

  const maskableSvg = Buffer.from(generateSvg(512, true));
  await sharp(maskableSvg).png().toFile(path.join(iconsDir, 'maskable-512.png'));

  console.log('PWA icons created successfully!');
}

buildIcons().catch(console.error);
