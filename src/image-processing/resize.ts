/**
 * Image resizing and canvas conversions with strict nearest-neighbor sampling.
 */

export function resizeNearestNeighbor(
  source: ImageData,
  targetWidth: number,
  targetHeight: number
): ImageData {
  const srcWidth = source.width;
  const srcHeight = source.height;
  const srcData = source.data;

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d')!;
  const targetImage = ctx.createImageData(targetWidth, targetHeight);
  const targetData = targetImage.data;

  const scaleX = srcWidth / targetWidth;
  const scaleY = srcHeight / targetHeight;

  for (let ty = 0; ty < targetHeight; ty++) {
    const sy = Math.floor(ty * scaleY);
    for (let tx = 0; tx < targetWidth; tx++) {
      const sx = Math.floor(tx * scaleX);

      const srcIdx = (sy * srcWidth + sx) * 4;
      const targetIdx = (ty * targetWidth + tx) * 4;

      targetData[targetIdx] = srcData[srcIdx];
      targetData[targetIdx + 1] = srcData[srcIdx + 1];
      targetData[targetIdx + 2] = srcData[srcIdx + 2];
      targetData[targetIdx + 3] = srcData[srcIdx + 3];
    }
  }

  return targetImage;
}

export function imageDataToCanvas(imageData: ImageData): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = imageData.width;
  canvas.height = imageData.height;
  const ctx = canvas.getContext('2d')!;
  ctx.putImageData(imageData, 0, 0);
  return canvas;
}

export function imageDataToDataUrl(imageData: ImageData, scale: number = 1): string {
  if (scale === 1) {
    return imageDataToCanvas(imageData).toDataURL('image/png');
  }

  const canvas = document.createElement('canvas');
  const w = imageData.width * scale;
  const h = imageData.height * scale;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  const srcCanvas = imageDataToCanvas(imageData);
  ctx.drawImage(srcCanvas, 0, 0, w, h);

  return canvas.toDataURL('image/png');
}

export async function dataUrlToImageData(dataUrl: string, width?: number, height?: number): Promise<ImageData> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const w = width || img.width;
      const h = height || img.height;

      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d')!;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, 0, 0, w, h);

      resolve(ctx.getImageData(0, 0, w, h));
    };
    img.onerror = (err) => reject(err);
    img.src = dataUrl;
  });
}
