export interface RemoveBackgroundOptions {
  /** Euclidean RGB distance tolerance from detected border background color (default: 40). */
  tolerance?: number;
  /** Output canvas width in pixels (default: 800). */
  targetWidth?: number;
  /** Output canvas height in pixels (default: 350). */
  targetHeight?: number;
}

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('No se pudo leer la imagen seleccionada.'));
    };
    img.src = url;
  });
}

function colorDistance(
  r1: number,
  g1: number,
  b1: number,
  r2: number,
  g2: number,
  b2: number,
): number {
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

/**
 * Removes a uniform studio background (e.g. solid white or light gray) using a
 * border-seeded BFS flood-fill so interior vehicle details (headlights, rims, reflections)
 * are preserved. Also softens fringe pixels to avoid white halos on dark backgrounds
 * and centers the vehicle on an 800x350 transparent WebP canvas.
 */
export async function removeSolidBackgroundFromImageFile(
  file: File,
  options: RemoveBackgroundOptions = {},
): Promise<File> {
  const tolerance = options.tolerance ?? 42;
  const softTolerance = tolerance + 26;
  const targetWidth = options.targetWidth ?? 800;
  const targetHeight = options.targetHeight ?? 350;

  const img = await loadImageElement(file);
  const width = img.naturalWidth || img.width;
  const height = img.naturalHeight || img.height;

  if (width === 0 || height === 0) {
    return file;
  }

  const srcCanvas = document.createElement('canvas');
  srcCanvas.width = width;
  srcCanvas.height = height;
  const srcCtx = srcCanvas.getContext('2d', { willReadFrequently: true });
  if (!srcCtx) {
    return file;
  }

  srcCtx.drawImage(img, 0, 0, width, height);
  const imageData = srcCtx.getImageData(0, 0, width, height);
  const data = imageData.data;

  // Check if border pixels are already mostly transparent (user already uploaded a cutout).
  const borderIndices: number[] = [];
  for (let x = 0; x < width; x++) {
    borderIndices.push(x);
    borderIndices.push((height - 1) * width + x);
  }
  for (let y = 1; y < height - 1; y++) {
    borderIndices.push(y * width);
    borderIndices.push(y * width + (width - 1));
  }

  let transparentBorderCount = 0;
  for (const idx of borderIndices) {
    if (data[idx * 4 + 3] < 20) transparentBorderCount++;
  }
  const alreadyTransparent = transparentBorderCount / Math.max(1, borderIndices.length) > 0.25;

  if (!alreadyTransparent) {
    // Sample average RGB from the 4 corners to detect the background color.
    const corners = [
      0,
      width - 1,
      (height - 1) * width,
      (height - 1) * width + (width - 1),
    ];
    let bgR = 0;
    let bgG = 0;
    let bgB = 0;
    for (const cIdx of corners) {
      bgR += data[cIdx * 4];
      bgG += data[cIdx * 4 + 1];
      bgB += data[cIdx * 4 + 2];
    }
    bgR = Math.round(bgR / corners.length);
    bgG = Math.round(bgG / corners.length);
    bgB = Math.round(bgB / corners.length);

    const totalPixels = width * height;
    const visited = new Uint8Array(totalPixels);
    const removed = new Uint8Array(totalPixels);
    const queue = new Int32Array(totalPixels);
    let head = 0;
    let tail = 0;

    const tryEnqueue = (pixelIdx: number) => {
      if (visited[pixelIdx]) return;
      const offset = pixelIdx * 4;
      const alpha = data[offset + 3];
      if (
        alpha < 20 ||
        colorDistance(data[offset], data[offset + 1], data[offset + 2], bgR, bgG, bgB) <=
          tolerance
      ) {
        visited[pixelIdx] = 1;
        removed[pixelIdx] = 1;
        queue[tail++] = pixelIdx;
      }
    };

    for (const idx of borderIndices) {
      tryEnqueue(idx);
    }

    while (head < tail) {
      const current = queue[head++];
      const x = current % width;
      const y = (current - x) / width;

      if (x > 0) tryEnqueue(current - 1);
      if (x < width - 1) tryEnqueue(current + 1);
      if (y > 0) tryEnqueue(current - width);
      if (y < height - 1) tryEnqueue(current + width);
    }

    // Clear removed background pixels and feather 1px fringe pixels for smooth edges.
    for (let i = 0; i < totalPixels; i++) {
      if (removed[i]) {
        data[i * 4 + 3] = 0;
      }
    }

    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const i = y * width + x;
        if (removed[i]) continue;

        const touchesBg =
          removed[i - 1] || removed[i + 1] || removed[i - width] || removed[i + width];
        if (!touchesBg) continue;

        const offset = i * 4;
        const dist = colorDistance(data[offset], data[offset + 1], data[offset + 2], bgR, bgG, bgB);
        if (dist < softTolerance) {
          const factor = Math.max(0, Math.min(1, (dist - tolerance * 0.5) / (softTolerance - tolerance * 0.5)));
          data[offset + 3] = Math.round(data[offset + 3] * factor);
        }
      }
    }

    srcCtx.putImageData(imageData, 0, 0);
  }

  // Compute tight bounding box of visible pixels to frame cleanly in 800x350 (16:7).
  let minX = width;
  let minY = height;
  let maxX = 0;
  let maxY = 0;
  let hasVisiblePixels = false;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const alpha = data[(y * width + x) * 4 + 3];
      if (alpha > 15) {
        hasVisiblePixels = true;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  const outCanvas = document.createElement('canvas');
  outCanvas.width = targetWidth;
  outCanvas.height = targetHeight;
  const outCtx = outCanvas.getContext('2d');
  if (!outCtx || !hasVisiblePixels) {
    return file;
  }

  const cropW = Math.max(1, maxX - minX + 1);
  const cropH = Math.max(1, maxY - minY + 1);
  const padX = targetWidth * 0.05;
  const padY = targetHeight * 0.07;
  const availW = targetWidth - padX * 2;
  const availH = targetHeight - padY * 2;
  const scale = Math.min(availW / cropW, availH / cropH);
  const drawW = cropW * scale;
  const drawH = cropH * scale;
  const drawX = (targetWidth - drawW) / 2;
  const drawY = (targetHeight - drawH) / 2;

  outCtx.imageSmoothingEnabled = true;
  outCtx.imageSmoothingQuality = 'high';
  outCtx.drawImage(srcCanvas, minX, minY, cropW, cropH, drawX, drawY, drawW, drawH);

  const blob = await new Promise<Blob | null>((resolve) => {
    outCanvas.toBlob(
      (b) => {
        if (b) {
          resolve(b);
        } else {
          outCanvas.toBlob((pngBlob) => resolve(pngBlob), 'image/png');
        }
      },
      'image/webp',
      0.92,
    );
  });

  if (!blob) {
    return file;
  }

  const baseName = file.name.replace(/\.[^.]+$/, '') || 'vehicle';
  const ext = blob.type === 'image/png' ? 'png' : 'webp';
  return new File([blob], `${baseName}-nobg.${ext}`, {
    type: blob.type || 'image/webp',
  });
}
