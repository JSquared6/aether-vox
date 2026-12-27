/** Draws the PNG icons that Android and iPhones need from public/icon.svg. Run `npm run icons` after changing it. */
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const BACKGROUND = '#0d0805';
const DRAWING_DPI = 384; // high enough to stay sharp at 512 pixels
/** Sizes in pixels. Android crops maskable icons, so that one keeps a 10% margin on every side. */
const ICONS = [
  { file: 'icon-192.png', size: 192, margin: 0 },
  { file: 'icon-512.png', size: 512, margin: 0 },
  { file: 'apple-touch-icon.png', size: 180, margin: 0 },
  { file: 'icon-maskable-512.png', size: 512, margin: 51 },
];

const PUBLIC = new URL('../public/', import.meta.url);
const drawing = await readFile(new URL('icon.svg', PUBLIC));

for (const { file, size, margin } of ICONS) {
  const artwork = size - 2 * margin;
  await sharp(drawing, { density: DRAWING_DPI })
    .resize(artwork, artwork)
    .extend({ top: margin, bottom: margin, left: margin, right: margin, background: BACKGROUND })
    .flatten({ background: BACKGROUND }) // iPhones show transparent areas as black
    .png()
    .toFile(fileURLToPath(new URL(file, PUBLIC)));
  console.log(`wrote public/${file}`);
}
