// Utility to compress and resize images before saving to Firestore to respect the 1MB document limit
export async function compressImage(
  fileOrDataUrl: File | string,
  maxWidth = 800,
  maxHeight = 800,
  quality = 0.92
): Promise<string> {
  if (typeof fileOrDataUrl === 'string' && fileOrDataUrl.startsWith('data:image/svg+xml')) {
    return fileOrDataUrl;
  }

  return new Promise((resolve) => {
    const img = new Image();

    img.onload = () => {
      let width = img.width;
      let height = img.height;

      if (width > maxWidth) {
        height = Math.round((height * maxWidth) / width);
        width = maxWidth;
      }

      if (height > maxHeight) {
        width = Math.round((width * maxHeight) / height);
        height = maxHeight;
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');

      if (!ctx) {
        resolve(typeof fileOrDataUrl === 'string' ? fileOrDataUrl : '');
        return;
      }

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, width, height);

      // SVG or Data URL with alpha: use PNG if transparent, else JPEG; automatically switch to WebP/smaller scale if PNG exceeds Firestore doc safety limit (~550KB)
      const isPng =
        (fileOrDataUrl instanceof File && (fileOrDataUrl.type === 'image/png' || fileOrDataUrl.type === 'image/webp')) ||
        (typeof fileOrDataUrl === 'string' && (fileOrDataUrl.startsWith('data:image/png') || fileOrDataUrl.startsWith('data:image/webp')));

      const MAX_SAFE_DATA_URL_LEN = 550000;
      const outputFormat = isPng ? 'image/png' : 'image/jpeg';
      let result = canvas.toDataURL(outputFormat, quality);

      if (result.length > MAX_SAFE_DATA_URL_LEN) {
        // First try WebP (preserves transparency with much smaller size)
        const webpResult = canvas.toDataURL('image/webp', Math.min(quality, 0.88));
        if (webpResult.startsWith('data:image/webp') && webpResult.length < result.length) {
          result = webpResult;
        }
      }

      // If still over budget, step down scale/quality
      let scale = 0.8;
      while (result.length > MAX_SAFE_DATA_URL_LEN && scale >= 0.35) {
        const sw = Math.max(120, Math.round(width * scale));
        const sh = Math.max(120, Math.round(height * scale));
        const smallCanvas = document.createElement('canvas');
        smallCanvas.width = sw;
        smallCanvas.height = sh;
        const sCtx = smallCanvas.getContext('2d');
        if (!sCtx) break;
        sCtx.imageSmoothingEnabled = true;
        sCtx.imageSmoothingQuality = 'high';
        sCtx.drawImage(img, 0, 0, sw, sh);

        const webpTry = smallCanvas.toDataURL('image/webp', 0.82);
        const jpegTry = smallCanvas.toDataURL('image/jpeg', 0.82);
        if (isPng && webpTry.startsWith('data:image/webp') && webpTry.length <= MAX_SAFE_DATA_URL_LEN) {
          result = webpTry;
          break;
        }
        result = jpegTry.length < webpTry.length ? jpegTry : webpTry;
        scale -= 0.15;
      }

      resolve(result);
    };

    img.onerror = () => {
      // Fallback
      if (typeof fileOrDataUrl === 'string') {
        resolve(fileOrDataUrl);
      } else {
        const reader = new FileReader();
        reader.onload = (e) => resolve(e.target?.result as string);
        reader.readAsDataURL(fileOrDataUrl);
      }
    };

    if (typeof fileOrDataUrl === 'string') {
      img.src = fileOrDataUrl;
    } else {
      const reader = new FileReader();
      reader.onload = (e) => {
        img.src = e.target?.result as string;
      };
      reader.readAsDataURL(fileOrDataUrl);
    }
  });
}
