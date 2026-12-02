import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const RAW_DIR = path.resolve('assets/raw');
const OUT_DIR = path.resolve('public/assets/sprites');
fs.mkdirSync(OUT_DIR, { recursive: true });

const SPRITE_IDS = [
  'girl_01',
  'girl_02',
  'girl_03',
  'girl_04',
  'girl_05',
  'girl_06',
  'girl_07',
  'girl_08',
  'girl_09',
  'girl_10',
  'girl_11',
  'girl_12',
  'player'
];

function isBgPixel(r, g, b) {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  return r >= 224 && g >= 224 && b >= 224 && (max - min) <= 26;
}

function isFringePixel(r, g, b) {
  const avg = (r + g + b) / 3;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  return avg >= 208 && (max - min) <= 24;
}

function keepLargestComponent(rgba, width, height) {
  const total = width * height;
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let bestPixels = [];

  for (let i = 0; i < total; i++) {
    if (visited[i] || rgba[i * 4 + 3] === 0) continue;
    let head = 0;
    let tail = 0;
    queue[tail++] = i;
    visited[i] = 1;
    const comp = [];

    while (head < tail) {
      const idx = queue[head++];
      comp.push(idx);
      const x = idx % width;
      const y = (idx - x) / width;

      if (x > 0) {
        const n = idx - 1;
        if (!visited[n] && rgba[n * 4 + 3] > 0) {
          visited[n] = 1;
          queue[tail++] = n;
        }
      }
      if (x < width - 1) {
        const n = idx + 1;
        if (!visited[n] && rgba[n * 4 + 3] > 0) {
          visited[n] = 1;
          queue[tail++] = n;
        }
      }
      if (y > 0) {
        const n = idx - width;
        if (!visited[n] && rgba[n * 4 + 3] > 0) {
          visited[n] = 1;
          queue[tail++] = n;
        }
      }
      if (y < height - 1) {
        const n = idx + width;
        if (!visited[n] && rgba[n * 4 + 3] > 0) {
          visited[n] = 1;
          queue[tail++] = n;
        }
      }
    }

    if (comp.length > bestPixels.length) {
      bestPixels = comp;
    }
  }

  const keep = new Uint8Array(total);
  for (const idx of bestPixels) keep[idx] = 1;
  for (let i = 0; i < total; i++) {
    if (!keep[i]) {
      rgba[i * 4 + 3] = 0;
    }
  }
}

async function processSprite(id) {
  const inputPath = path.join(RAW_DIR, `${id}.jpg`);
  const { data, info } = await sharp(inputPath)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const { width, height } = info;
  const rgba = new Uint8Array(data);
  const total = width * height;
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const tryEnqueue = (x, y) => {
    const idx = y * width + x;
    if (visited[idx]) return;
    const off = idx * 4;
    if (isBgPixel(rgba[off], rgba[off + 1], rgba[off + 2])) {
      visited[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < width; x++) {
    tryEnqueue(x, 0);
    tryEnqueue(x, height - 1);
  }
  for (let y = 1; y < height - 1; y++) {
    tryEnqueue(0, y);
    tryEnqueue(width - 1, y);
  }

  while (head < tail) {
    const idx = queue[head++];
    rgba[idx * 4 + 3] = 0;
    const x = idx % width;
    const y = (idx - x) / width;

    if (x > 0) tryEnqueue(x - 1, y);
    if (x < width - 1) tryEnqueue(x + 1, y);
    if (y > 0) tryEnqueue(x, y - 1);
    if (y < height - 1) tryEnqueue(x, y + 1);
  }

  // 1-pass gentle fringe cleanup only on pixels directly adjacent to transparent background
  const fringeClear = [];
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const idx = y * width + x;
      const off = idx * 4;
      if (rgba[off + 3] === 0) continue;
      const adjTransparent =
        rgba[(idx - 1) * 4 + 3] === 0 ||
        rgba[(idx + 1) * 4 + 3] === 0 ||
        rgba[(idx - width) * 4 + 3] === 0 ||
        rgba[(idx + width) * 4 + 3] === 0;
      if (adjTransparent && isFringePixel(rgba[off], rgba[off + 1], rgba[off + 2])) {
        fringeClear.push(idx);
      }
    }
  }
  for (const idx of fringeClear) {
    rgba[idx * 4 + 3] = 0;
  }

  // Remove any detached floating corner watermark or speck
  keepLargestComponent(rgba, width, height);

  // Compute tight opaque bounding box
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;
  let opaqueCount = 0;
  let whiteInteriorCount = 0;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const off = (y * width + x) * 4;
      if (rgba[off + 3] > 0) {
        opaqueCount++;
        if (rgba[off] > 215 && rgba[off + 1] > 215 && rgba[off + 2] > 215) {
          whiteInteriorCount++;
        }
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  const cropW = maxX - minX + 1;
  const cropH = maxY - minY + 1;

  const croppedBuffer = await sharp(Buffer.from(rgba), {
    raw: { width, height, channels: 4 }
  })
    .extract({ left: minX, top: minY, width: cropW, height: cropH })
    .png()
    .toBuffer();

  // In-game sprite: height 96px with 4px transparent padding around
  const targetInnerH = 92;
  const targetInnerW = Math.max(1, Math.round((cropW / cropH) * targetInnerH));
  const spriteOut = path.join(OUT_DIR, `${id}.png`);
  await sharp(croppedBuffer)
    .resize(targetInnerW, targetInnerH, { kernel: sharp.kernel.nearest })
    .extend({
      top: 4,
      bottom: 2,
      left: 4,
      right: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 }
    })
    .png()
    .toFile(spriteOut);

  // Portrait sprite: upper 58% head+shoulders centered on 160x160 transparent canvas
  const portCropH = Math.max(1, Math.round(cropH * 0.58));
  const portCropped = await sharp(croppedBuffer)
    .extract({ left: 0, top: 0, width: cropW, height: portCropH })
    .resize(144, 144, {
      fit: 'contain',
      kernel: sharp.kernel.nearest,
      background: { r: 0, g: 0, b: 0, alpha: 0 }
    })
    .png()
    .toBuffer();

  const portraitOut = path.join(OUT_DIR, `${id}_portrait.png`);
  await sharp({
    create: {
      width: 160,
      height: 160,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 }
    }
  })
    .composite([{ input: portCropped, gravity: 'south' }])
    .png()
    .toFile(portraitOut);

  const transparentPct = (((total - opaqueCount) / total) * 100).toFixed(1);
  console.log(
    `[sprite] ${id.padEnd(8)} -> ${targetInnerW + 8}x${targetInnerH + 6} | transparent=${transparentPct}% | white_interior_px=${whiteInteriorCount}`
  );
}

for (const id of SPRITE_IDS) {
  await processSprite(id);
}
console.log('[process-sprites] All 13 sprites & 13 portraits generated successfully!');
