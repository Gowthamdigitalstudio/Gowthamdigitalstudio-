import { useEffect, useState } from 'react';
import { resolveAttachmentDataUrl } from '../lib/uploads';

interface StudioImageProps {
  src: string;
  alt: string;
  titleFallback?: string;
  className?: string;
}

export function StudioImage({ src, alt, titleFallback, className = '' }: StudioImageProps) {
  const [resolvedSrc, setResolvedSrc] = useState<string>(
    src.startsWith('firestore-asset://') ? '' : src,
  );
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let mounted = true;
    setFailed(false);

    if (!src) {
      setFailed(true);
      setResolvedSrc('');
      return;
    }

    if (src.startsWith('firestore-asset://')) {
      resolveAttachmentDataUrl(src)
        .then((dataUrl) => {
          if (mounted) {
            if (dataUrl) {
              setResolvedSrc(dataUrl);
            } else {
              setFailed(true);
            }
          }
        })
        .catch(() => {
          if (mounted) setFailed(true);
        });
    } else {
      setResolvedSrc(src);
    }

    return () => {
      mounted = false;
    };
  }, [src]);

  if (failed || !resolvedSrc) {
    return (
      <div
        className={`relative overflow-hidden bg-gradient-to-br from-[#1C1C1C] via-[#151515] to-[#0D0D0D] flex flex-col items-center justify-center p-6 text-center ${className}`}
      >
        <div className="w-10 h-10 rounded-lg border border-[#D4AF37]/30 flex items-center justify-center mb-3">
          <svg
            viewBox="0 0 24 24"
            className="w-5 h-5 text-[#D4AF37]"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          >
            <path d="M4 5a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5Z" />
            <path d="m4 16 5-5 4 4 3-3 4 4" />
          </svg>
        </div>
        <span className="text-xs font-medium text-neutral-300 line-clamp-2 max-w-[200px]">
          {titleFallback || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
