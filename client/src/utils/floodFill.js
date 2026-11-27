// Pure JavaScript edge-aware, seed-anchored flood fill for single-wall selection.
// The mask has a 1px border: index = (y + 1) * mask.cols + (x + 1)

export const createMask = (width, height) => ({
  data: new Uint8Array((width + 2) * (height + 2)),
  cols: width + 2,
  rows: height + 2,
});

export const clearMask = (mask) => mask.data.fill(0);

// Computes a 3x3 Sobel gradient magnitude map (0-255) on luminance so wall corners,
// baseboards, door frames, and floor lines act as natural boundaries.
export function computeEdgeMap(imageData) {
  const { width, height, data } = imageData;
  const lum = new Float32Array(width * height);

  for (let i = 0, p = 0; i < lum.length; i++, p += 4) {
    lum[i] = 0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2];
  }

  const edges = new Uint8Array(width * height);

  for (let y = 1; y < height - 1; y++) {
    const row = y * width;
    for (let x = 1; x < width - 1; x++) {
      const idx = row + x;
      const tl = lum[idx - width - 1];
      const tc = lum[idx - width];
      const tr = lum[idx - width + 1];
      const ml = lum[idx - 1];
      const mr = lum[idx + 1];
      const bl = lum[idx + width - 1];
      const bc = lum[idx + width];
      const br = lum[idx + width + 1];

      const gx = -tl + tr - 2 * ml + 2 * mr - bl + br;
      const gy = -tl - 2 * tc - tr + bl + 2 * bc + br;
      // Scale down Sobel sum (max ~1020) into 0-255 range
      const mag = Math.min(255, Math.round((Math.abs(gx) + Math.abs(gy)) * 0.25));
      edges[idx] = mag;
    }
  }

  return edges;
}

// Seed-anchored + local-step + edge-aware flood fill.
// Prevents leaking across wall corners, baseboards, and floors.
export function floodFillMask(imageData, mask, startX, startY, tolerance = 18, edgeMap = null) {
  const { width, height, data } = imageData;
  const maskData = mask.data;
  const maskWidth = mask.cols;

  if (startX < 0 || startY < 0 || startX >= width || startY >= height) return 0;
  if (maskData[(startY + 1) * maskWidth + startX + 1]) return 0;

  const seedIdx = (startY * width + startX) * 4;
  const sr = data[seedIdx];
  const sg = data[seedIdx + 1];
  const sb = data[seedIdx + 2];

  // Seed tolerance prevents drifting onto floors/other walls;
  // step tolerance handles smooth lighting gradients on the same wall.
  const seedTol = Math.max(10, Math.round(tolerance * 1.9));
  const stepTol = Math.max(4, Math.round(tolerance * 0.55));
  const edgeLimit = Math.max(18, 72 - tolerance);

  const stack = new Int32Array(width * height);
  let top = 0;
  let selected = 0;

  stack[top++] = startY * width + startX;
  maskData[(startY + 1) * maskWidth + startX + 1] = 255;

  while (top > 0) {
    const pixel = stack[--top];
    selected++;

    const x = pixel % width;
    const y = (pixel - x) / width;
    const i = pixel * 4;
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];

    for (let n = 0; n < 4; n++) {
      const nx = n === 0 ? x - 1 : n === 1 ? x + 1 : x;
      const ny = n === 2 ? y - 1 : n === 3 ? y + 1 : y;

      if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;

      const maskIndex = (ny + 1) * maskWidth + nx + 1;
      if (maskData[maskIndex]) continue;

      const nPixel = ny * width + nx;
      if (edgeMap && edgeMap[nPixel] >= edgeLimit) continue;

      const j = nPixel * 4;
      const nr = data[j];
      const ng = data[j + 1];
      const nb = data[j + 2];

      // Check local step similarity
      if (
        Math.abs(nr - r) > stepTol ||
        Math.abs(ng - g) > stepTol ||
        Math.abs(nb - b) > stepTol
      ) {
        continue;
      }

      // Check seed similarity (prevents colour drift across the whole room)
      if (
        Math.abs(nr - sr) > seedTol ||
        Math.abs(ng - sg) > seedTol ||
        Math.abs(nb - sb) > seedTol
      ) {
        continue;
      }

      maskData[maskIndex] = 255;
      stack[top++] = nPixel;
    }
  }

  return selected;
}
