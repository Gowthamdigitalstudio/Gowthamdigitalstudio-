import QRCode from 'qrcode';
import { useEffect, useState } from 'react';
import { StudioImage } from './StudioImage';

interface UpiQrCodeProps {
  upiLink?: string;
  customQrUrl?: string;
  label: string;
  size?: number;
}

export function UpiQrCode({ upiLink, customQrUrl, label, size = 180 }: UpiQrCodeProps) {
  const [generatedDataUrl, setGeneratedDataUrl] = useState<string>('');

  useEffect(() => {
    let active = true;
    if (customQrUrl || !upiLink) {
      setGeneratedDataUrl('');
      return;
    }

    QRCode.toDataURL(upiLink, {
      width: size * 2,
      margin: 2,
      color: {
        dark: '#101010',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (active) setGeneratedDataUrl(url);
      })
      .catch(() => {
        if (active) setGeneratedDataUrl('');
      });

    return () => {
      active = false;
    };
  }, [upiLink, customQrUrl, size]);

  if (customQrUrl) {
    return (
      <div className="bg-white p-2.5 rounded-xl inline-block border border-[#D4AF37]/40">
        <StudioImage
          src={customQrUrl}
          alt={label}
          titleFallback={label}
          className="w-44 h-44 object-contain rounded"
        />
      </div>
    );
  }

  if (!generatedDataUrl) {
    return null;
  }

  return (
    <div className="bg-white p-2.5 rounded-xl inline-block border border-[#D4AF37]/40">
      <img
        src={generatedDataUrl}
        alt={label}
        width={size}
        height={size}
        className="w-44 h-44 object-contain rounded"
      />
    </div>
  );
}
