// Genera los iconos PNG de la app (una mancuerna blanca sobre violeta). Uso: node scripts/make-icons.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { crc32, deflateSync } from 'node:zlib';

const BG = [0x6a, 0x3d, 0xb8];
const FG = [0xff, 0xff, 0xff];
// Rectángulos redondeados en coordenadas de 0 a 100: [x, y, ancho, alto, radio]
const SHAPES = [
  [30, 46, 40, 8, 2],   // barra
  [23, 31, 11, 38, 5],  // disco izquierdo
  [66, 31, 11, 38, 5],  // disco derecho
  [14, 39, 9, 22, 4],   // tope izquierdo
  [77, 39, 9, 22, 4],   // tope derecho
];

function inside(x, y, [rx, ry, w, h, r]) {
  if (x < rx || x > rx + w || y < ry || y > ry + h) return false;
  const dx = Math.max(rx + r - x, 0, x - (rx + w - r));
  const dy = Math.max(ry + r - y, 0, y - (ry + h - r));
  return dx * dx + dy * dy <= r * r;
}

/** scale < 1 encoge el dibujo hacia el centro (margen seguro de los iconos «maskable»). */
function png(size, scale) {
  const SS = 4;
  const raw = Buffer.alloc((size * 3 + 1) * size);
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      let hit = 0;
      for (let sy = 0; sy < SS; sy++) for (let sx = 0; sx < SS; sx++) {
        const x = (((px + (sx + 0.5) / SS) / size) * 100 - 50) / scale + 50;
        const y = (((py + (sy + 0.5) / SS) / size) * 100 - 50) / scale + 50;
        if (SHAPES.some((s) => inside(x, y, s))) hit++;
      }
      const a = hit / (SS * SS);
      const o = py * (size * 3 + 1) + 1 + px * 3;
      for (let c = 0; c < 3; c++) raw[o + c] = Math.round(BG[c] + (FG[c] - BG[c]) * a);
    }
  }
  const chunk = (type, data) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type), data]);
    const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body) >>> 0);
    return Buffer.concat([len, body, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 2; // 8 bits, RGB sin transparencia (iOS la pinta de negro)
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

const dir = new URL('../public/icons/', import.meta.url);
mkdirSync(dir, { recursive: true });
for (const [name, size, scale] of [['icon-192.png', 192, 1.08], ['icon-512.png', 512, 1.08], ['maskable-512.png', 512, 0.9], ['apple-touch-icon.png', 180, 1.05], ['favicon-48.png', 48, 1.15]]) {
  writeFileSync(new URL(name, dir), png(size, scale));
}
console.log('Iconos generados en public/icons/');
