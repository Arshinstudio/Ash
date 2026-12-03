import { auth } from '../lib/firebase';

const ALLOWED_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_RAW_BYTES = 10 * 1024 * 1024; // 10 MB raw file cap

export interface ProcessedUploadImage {
  galleryDataUrl: string;
  thumbnailDataUrl: string;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  byteSize: number;
  sha256: string;
}

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not decode image file.'));
    };
    img.src = objectUrl;
  });
}

function renderCanvasDataUrl(
  img: HTMLImageElement,
  maxDim: number,
  quality: number
): string {
  const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
  const width = Math.max(1, Math.round(img.width * scale));
  const height = Math.max(1, Math.round(img.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable.');
  ctx.drawImage(img, 0, 0, width, height);
  // JPEG gives universal browser support + predictable compact size
  return canvas.toDataURL('image/jpeg', quality);
}

export async function processAndValidatePhotoFile(
  file: File
): Promise<ProcessedUploadImage> {
  if (!ALLOWED_MIMES.has(file.type)) {
    throw new Error('Only JPEG, PNG, and WebP images are supported.');
  }
  if (file.size <= 0 || file.size > MAX_RAW_BYTES) {
    throw new Error('Image file must be under 10 MB.');
  }

  const img = await loadImageElement(file);

  // Produce crisp gallery asset (<= 240 KB)
  let quality = 0.84;
  let galleryDataUrl = renderCanvasDataUrl(img, 720, quality);
  while (galleryDataUrl.length > 320_000 && quality > 0.45) {
    quality -= 0.1;
    galleryDataUrl = renderCanvasDataUrl(img, 640, quality);
  }
  if (galleryDataUrl.length > 340_000) {
    galleryDataUrl = renderCanvasDataUrl(img, 480, 0.55);
  }

  // Produce compact card thumbnail (<= 75 KB) for publicProfiles.photoURL
  let thumbQuality = 0.72;
  let thumbnailDataUrl = renderCanvasDataUrl(img, 360, thumbQuality);
  while (thumbnailDataUrl.length > 78_000 && thumbQuality > 0.35) {
    thumbQuality -= 0.1;
    thumbnailDataUrl = renderCanvasDataUrl(img, 300, thumbQuality);
  }

  // Validate against server-side magic-byte & rate-limit endpoint
  const fbUser = auth.currentUser;
  if (!fbUser) {
    throw new Error('Authentication required to upload images.');
  }
  const token = await fbUser.getIdToken();
  const res = await fetch('/api/media/validate-photo', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ dataUrl: galleryDataUrl }),
  });

  const payload = (await res.json()) as {
    valid?: boolean;
    mimeType?: 'image/jpeg' | 'image/png' | 'image/webp';
    byteSize?: number;
    sha256?: string;
    error?: string;
  };

  if (!res.ok || !payload.valid) {
    throw new Error(payload.error || 'Server rejected uploaded image.');
  }

  return {
    galleryDataUrl,
    thumbnailDataUrl,
    mimeType: payload.mimeType || 'image/jpeg',
    byteSize: payload.byteSize || Math.round(galleryDataUrl.length * 0.75),
    sha256: payload.sha256 || '',
  };
}
