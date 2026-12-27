// The "Now playing" picture: the banner on top, a dark strip with the song's picture, name and details under it.
import { createCanvas, GlobalFonts, loadImage } from '@napi-rs/canvas';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const subsets = ['latin', 'latin-ext', 'cyrillic', 'greek'];
for (const subset of subsets) {
  for (const weight of [500, 700]) GlobalFonts.registerFromPath(require.resolve(`@fontsource/inter/files/inter-${subset}-${weight}-normal.woff2`), `Inter-${subset}-${weight}`);
}
// Android has no font config, so its color emoji font is registered by hand (names like "Alex_Volt⚡").
for (const path of ['/system/fonts/NotoColorEmoji.ttf', '/system/fonts/NotoColorEmojiLegacy.ttf', '/system/fonts/HwColorEmoji.ttf', '/system/fonts/SamsungColorEmoji.ttf']) {
  if (existsSync(path)) {
    GlobalFonts.registerFromPath(path, 'Noto Color Emoji');
    break;
  }
}
const font = (weight, size) => `${weight} ${size}px ${subsets.map((s) => `"Inter-${s}-${weight}"`).join(', ')}, "Noto Color Emoji", sans-serif`;

const W = 1240; // twice the size Discord shows it, so it stays sharp on phones
const STRIP = 192;
let banner;

function roundRect(c, x, y, w, h, r) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
}

/** Shrinks the text to fit, and cuts it with "…" if it is still too long. */
function fitText(c, text, max, weight, size, min) {
  let s = size;
  c.font = font(weight, s);
  while (c.measureText(text).width > max && s > min) c.font = font(weight, --s);
  if (c.measureText(text).width <= max) return text;
  let t = text;
  while (t.length > 1 && c.measureText(`${t}…`).width > max) t = t.slice(0, -1);
  return `${t.trimEnd()}…`;
}

/** song: { title, length, by, volume, thumb (an image or null) } → PNG */
export async function renderCard(song) {
  banner ??= await loadImage(fileURLToPath(new URL('../assets/banner.jpg', import.meta.url)));
  const bh = Math.round((W * banner.height) / banner.width);
  const H = bh + STRIP;
  const canvas = createCanvas(W, H);
  const c = canvas.getContext('2d');
  roundRect(c, 0, 0, W, H, 24);
  c.clip();
  c.drawImage(banner, 0, 0, W, bh);
  c.fillStyle = '#141720';
  c.fillRect(0, bh, W, STRIP);
  c.fillStyle = '#4fc3f7';
  c.fillRect(0, bh, W, 4);

  // the song's picture (16:9, like YouTube's), or a plain one if there is none
  const tx = 32;
  const ty = bh + 28;
  const tw = 240;
  const th = 136;
  c.save();
  roundRect(c, tx, ty, tw, th, 20);
  c.clip();
  if (song.thumb) {
    const s = Math.max(tw / song.thumb.width, th / song.thumb.height);
    const w = song.thumb.width * s;
    const h = song.thumb.height * s;
    c.drawImage(song.thumb, tx + (tw - w) / 2, ty + (th - h) / 2, w, h);
  } else {
    const g = c.createLinearGradient(tx, ty, tx + tw, ty + th);
    g.addColorStop(0, '#2a3550');
    g.addColorStop(1, '#1b2030');
    c.fillStyle = g;
    c.fillRect(tx, ty, tw, th);
    // a music note, drawn (the font has no ♪)
    const cx = tx + tw / 2;
    const cy = ty + th / 2;
    c.fillStyle = '#4fc3f7';
    c.beginPath();
    c.ellipse(cx - 12, cy + 22, 17, 13, -0.4, 0, Math.PI * 2);
    c.fill();
    c.fillRect(cx + 1, cy - 34, 7, 56);
    c.beginPath();
    c.moveTo(cx + 8, cy - 34);
    c.quadraticCurveTo(cx + 34, cy - 20, cx + 28, cy + 2);
    c.quadraticCurveTo(cx + 26, cy - 12, cx + 8, cy - 16);
    c.fill();
  }
  c.restore();
  c.strokeStyle = 'rgba(255,255,255,0.22)';
  c.lineWidth = 3;
  roundRect(c, tx, ty, tw, th, 20);
  c.stroke();

  const x = tx + tw + 32;
  const max = W - x - 36;
  c.textAlign = 'left';
  c.textBaseline = 'alphabetic';
  c.fillStyle = '#7fd3ff';
  c.font = font(700, 22);
  c.fillText('NOW PLAYING', x, bh + 64);
  c.fillStyle = '#ffffff';
  c.fillText(fitText(c, song.title, max, 700, 44, 30), x, bh + 116);
  c.fillStyle = 'rgba(255,255,255,0.7)';
  const details = [song.length, song.by && `Requested by ${song.by}`, `Volume ${song.volume}%`].filter(Boolean).join('  ·  ');
  c.fillText(fitText(c, details, max, 500, 26, 20), x, bh + 158);
  return canvas.encode('png');
}

const thumbs = new Map(); // url -> image (the last few)

/** Downloads the song's picture; null if it does not come in 5 seconds. */
export async function loadThumb(url, get = fetch) {
  if (!url) return null;
  if (thumbs.has(url)) return thumbs.get(url);
  try {
    const res = await get(url, { signal: AbortSignal.timeout(5_000) });
    if (!res.ok) return null;
    const img = await loadImage(Buffer.from(await res.arrayBuffer()));
    thumbs.set(url, img);
    if (thumbs.size > 20) thumbs.delete(thumbs.keys().next().value);
    return img;
  } catch {
    return null;
  }
}
