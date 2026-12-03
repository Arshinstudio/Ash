import React, { useEffect, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { isSafeImageSource } from '../utils/validation';

const FALLBACK_AVATAR =
  'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=700&q=80';

const assetCache = new Map<string, string>();

export function primePhotoAssetCache(assetId: string, dataUrl: string): void {
  assetCache.set(`asset:${assetId}`, dataUrl);
}

interface SmartImageProps extends Omit<React.ImgHTMLAttributes<HTMLImageElement>, 'src'> {
  src?: string;
  fallback?: string;
}

export const SmartImage: React.FC<SmartImageProps> = ({
  src,
  fallback = FALLBACK_AVATAR,
  alt = '',
  ...rest
}) => {
  const [resolved, setResolved] = useState<string>(() => {
    if (!src || !isSafeImageSource(src)) return fallback;
    if (src.startsWith('asset:')) {
      return assetCache.get(src) || fallback;
    }
    return src;
  });

  useEffect(() => {
    let active = true;
    if (!src || !isSafeImageSource(src)) {
      setResolved(fallback);
      return;
    }
    if (!src.startsWith('asset:')) {
      setResolved(src);
      return;
    }

    const cached = assetCache.get(src);
    if (cached) {
      setResolved(cached);
      return;
    }

    const assetId = src.slice('asset:'.length);
    getDoc(doc(db, 'photoAssets', assetId))
      .then((snap) => {
        if (!active) return;
        const dataUrl = snap.exists() ? String(snap.data()?.dataUrl || '') : '';
        if (dataUrl && isSafeImageSource(dataUrl)) {
          assetCache.set(src, dataUrl);
          setResolved(dataUrl);
        } else {
          setResolved(fallback);
        }
      })
      .catch(() => {
        if (active) setResolved(fallback);
      });

    return () => {
      active = false;
    };
  }, [src, fallback]);

  return <img src={resolved} alt={alt} {...rest} />;
};
