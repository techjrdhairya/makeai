// Make every icon a new Make site needs from ONE svg.
//   npm i -D sharp
//   node build-icons.mjs path/to/your-icon.svg path/to/site/public
// Produces: favicon.svg, favicon-32.png, apple-touch-icon.png (180), icon-192.png, icon-512.png, icon-maskable-512.png
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';

const [src, out = 'public'] = process.argv.slice(2);
if (!src) { console.error('usage: node build-icons.mjs icon.svg [outDir]'); process.exit(1); }
fs.mkdirSync(out, { recursive: true });
const svg = fs.readFileSync(src);
fs.copyFileSync(src, path.join(out, 'favicon.svg'));
const png = (size, name) => sharp(svg, { density: 384 }).resize(size, size).png().toFile(path.join(out, name));
await Promise.all([
  png(32, 'favicon-32.png'), png(180, 'apple-touch-icon.png'),
  png(192, 'icon-192.png'), png(512, 'icon-512.png'),
]);
// Maskable: full-bleed gradient square (no rounded corners) with the icon at 80% so OS masks never clip it
const inner = await sharp(svg, { density: 384 }).resize(410, 410).png().toBuffer();
await sharp({ create: { width: 512, height: 512, channels: 4, background: '#5b3fe0' } })
  .composite([{ input: inner, gravity: 'center' }]).png().toFile(path.join(out, 'icon-maskable-512.png'));
console.log('Icons written to', out);
