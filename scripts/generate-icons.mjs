import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const OUT_DIR = path.resolve(process.cwd(), 'icons');
const SIZES = [16, 32, 48, 128, 256, 512];

function makeCrcTable() {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[n] = c >>> 0;
  }
  return table;
}

const CRC_TABLE = makeCrcTable();

function crc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i += 1) {
    c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const crcBuf = Buffer.concat([typeBuf, data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(crcBuf), 0);
  return Buffer.concat([length, typeBuf, data, crc]);
}

function encodePng(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y += 1) {
    const rowStart = y * (stride + 1);
    raw[rowStart] = 0;
    rgba.copy(raw, rowStart + 1, y * stride, y * stride + stride);
  }

  const compressed = zlib.deflateSync(raw, { level: 9 });

  return Buffer.concat([
    signature,
    chunk('IHDR', ihdr),
    chunk('IDAT', compressed),
    chunk('IEND', Buffer.alloc(0))
  ]);
}

function clamp(v, min = 0, max = 255) {
  return Math.max(min, Math.min(max, v));
}

function mix(a, b, t) {
  return a + (b - a) * t;
}

function bgColor(x, y) {
  const t = clamp((x * 0.55 + y * 0.45), 0, 1);
  return [
    Math.round(mix(13, 22, t)),
    Math.round(mix(17, 27, t)),
    Math.round(mix(23, 34, t))
  ];
}

function insideRoundedRect(x, y, left, top, right, bottom, radius) {
  const qx = Math.abs(x - (left + right) / 2) - (right - left) / 2 + radius;
  const qy = Math.abs(y - (top + bottom) / 2) - (bottom - top) / 2 + radius;
  const ox = Math.max(qx, 0);
  const oy = Math.max(qy, 0);
  return (ox * ox + oy * oy) <= radius * radius;
}

function inCircle(x, y, cx, cy, r) {
  const dx = x - cx;
  const dy = y - cy;
  return (dx * dx + dy * dy) <= r * r;
}

function draw(size) {
  const data = Buffer.alloc(size * size * 4);
  const radius = size * 0.205;

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const i = (y * size + x) * 4;
      const xn = (x + 0.5) / size;
      const yn = (y + 0.5) / size;

      const inRect = insideRoundedRect(
        x + 0.5,
        y + 0.5,
        size * 0.06,
        size * 0.06,
        size * 0.94,
        size * 0.94,
        radius
      );

      if (!inRect) {
        data[i] = 0;
        data[i + 1] = 0;
        data[i + 2] = 0;
        data[i + 3] = 0;
        continue;
      }

      const [r, g, b] = bgColor(xn, yn);
      data[i] = r;
      data[i + 1] = g;
      data[i + 2] = b;
      data[i + 3] = 255;

      if (inCircle(xn, yn, 0.5, 0.51, 0.31)) {
        data[i] = 15;
        data[i + 1] = 22;
        data[i + 2] = 32;
      }

      const moonOuter = inCircle(xn, yn, 0.56, 0.49, 0.25);
      const moonCut = inCircle(xn, yn, 0.64, 0.44, 0.23);
      if (moonOuter && !moonCut) {
        const mt = clamp((yn - 0.24) / 0.5, 0, 1);
        data[i] = Math.round(mix(94, 47, mt));
        data[i + 1] = Math.round(mix(162, 107, mt));
        data[i + 2] = 255;
      }

      const stars = [
        [0.68, 0.28, 0.020],
        [0.76, 0.36, 0.014],
        [0.79, 0.28, 0.010]
      ];
      for (const [sx, sy, sr] of stars) {
        if (inCircle(xn, yn, sx, sy, sr)) {
          data[i] = 155;
          data[i + 1] = 194;
          data[i + 2] = 255;
        }
      }
    }
  }

  return data;
}

fs.mkdirSync(OUT_DIR, { recursive: true });

for (const size of SIZES) {
  const pixels = draw(size);
  const png = encodePng(size, size, pixels);
  const file = path.join(OUT_DIR, `icon-${size}.png`);
  fs.writeFileSync(file, png);
  process.stdout.write(`Generated ${file}\n`);
}
