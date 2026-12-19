/**
 * Génère les icônes PWA et les écrans de lancement iOS à partir d'un SVG.
 * Usage (une seule fois, résultats déjà fournis dans public/) :
 *   npm i -D sharp && node scripts/generate-icons.mjs
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
let sharp;
try { sharp = require('sharp'); } catch { sharp = require(process.env.SHARP_PATH); }

const mark = (s) => `
  <g transform="translate(${s * 0.5} ${s * 0.53}) scale(${s / 512})">
    <path d="M-120 40 A120 120 0 0 1 120 40" fill="none" stroke="#FFFFFF" stroke-opacity="0.35" stroke-width="18" stroke-linecap="round"/>
    <path d="M-150 120 L-150 -60 L-75 -60 L0 40 L75 -60 L150 -60 L150 120 L88 120 L88 20 L0 130 L-88 20 L-88 120 Z" fill="#FFFFFF"/>
    <path d="M0 -175 l14 38 38 14 -38 14 -14 38 -14 -38 -38 -14 38 -14 z" fill="#FFFFFF"/>
  </g>`;

const bg = (w, h) => `
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#101A33"/><stop offset="0.55" stop-color="#3478F6"/><stop offset="1" stop-color="#7856FF"/>
    </linearGradient>
    <radialGradient id="r" cx="0.8" cy="0.15" r="0.7"><stop offset="0" stop-color="#7856FF" stop-opacity="0.55"/><stop offset="1" stop-color="#7856FF" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="${w}" height="${h}" fill="url(#g)"/><rect width="${w}" height="${h}" fill="url(#r)"/>`;

const iconSvg = (s, maskable = false) => `<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="0 0 ${s} ${s}">${bg(s, s)}${maskable ? `<g transform="translate(${s * 0.1} ${s * 0.1}) scale(0.8)">${mark(s)}</g>` : mark(s)}</svg>`;

const splashSvg = (w, h) => {
  const s = Math.round(Math.min(w, h) * 0.34);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <rect width="${w}" height="${h}" fill="#0A1124"/>
  <circle cx="${w * 0.85}" cy="${h * 0.12}" r="${w * 0.5}" fill="#7856FF" opacity="0.18"/>
  <circle cx="${w * 0.1}" cy="${h * 0.9}" r="${w * 0.45}" fill="#3478F6" opacity="0.16"/>
  <g transform="translate(${(w - s) / 2} ${(h - s) / 2 - h * 0.04})"><rect width="${s}" height="${s}" rx="${s * 0.22}" fill="#101A33"/>
    <svg width="${s}" height="${s}" viewBox="0 0 ${s} ${s}"><clipPath id="c"><rect width="${s}" height="${s}" rx="${s * 0.22}"/></clipPath><g clip-path="url(#c)">${bg(s, s)}${mark(s)}</g></svg></g>
  <text x="${w / 2}" y="${h / 2 + s * 0.62}" text-anchor="middle" font-family="Liberation Sans, Arial, sans-serif" font-weight="700" font-size="${w * 0.072}" fill="#FFFFFF">OptiMIST Monday</text>
  <text x="${w / 2}" y="${h / 2 + s * 0.62 + w * 0.07}" text-anchor="middle" font-family="Liberation Sans, Arial, sans-serif" font-size="${w * 0.042}" fill="#FFFFFF" fill-opacity="0.65">Make Mondays Matter.</text>
</svg>`;
};

// [largeur px, hauteur px, largeur CSS, hauteur CSS, ratio]
export const SPLASH = [
  [1320, 2868, 440, 956, 3], [1206, 2622, 402, 874, 3], [1290, 2796, 430, 932, 3], [1179, 2556, 393, 852, 3],
  [1284, 2778, 428, 926, 3], [1170, 2532, 390, 844, 3], [1125, 2436, 375, 812, 3], [1242, 2688, 414, 896, 3],
  [828, 1792, 414, 896, 2], [1080, 2340, 360, 780, 3], [750, 1334, 375, 667, 2], [1242, 2208, 414, 736, 3],
];

mkdirSync('public/icons', { recursive: true });
mkdirSync('public/splash', { recursive: true });
writeFileSync('public/icons/icon.svg', iconSvg(512));
for (const [name, size, maskable] of [['icon-192.png', 192], ['icon-512.png', 512], ['icon-maskable-512.png', 512, true], ['apple-touch-icon.png', 180], ['favicon-32.png', 32]]) {
  await sharp(Buffer.from(iconSvg(size, maskable))).png().toFile(`public/icons/${name}`);
}
for (const [w, h] of SPLASH) await sharp(Buffer.from(splashSvg(w, h))).png({ compressionLevel: 9, palette: true }).toFile(`public/splash/splash-${w}x${h}.png`);
console.log('Icônes et écrans de lancement générés.');
