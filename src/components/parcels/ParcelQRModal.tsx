import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import type { Parcel } from '@/types';
import { X, Download, QrCode } from 'lucide-react';

interface Props {
  parcel: Parcel;
  open: boolean;
  onClose: () => void;
}

export default function ParcelQRModal({ parcel, open, onClose }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [dataUrl, setDataUrl] = useState<string>('');

  useEffect(() => {
    if (!open) return;
    // Le QR encode le numéro de suivi (unique et scannable côté chauffeur)
    const payload = JSON.stringify({
      tracking: parcel.trackingNumber,
      id: parcel.id,
      origin: parcel.originCity,
      destination: parcel.destinationCity
    });
    QRCode.toDataURL(payload, { width: 320, margin: 2, color: { dark: '#087A4B', light: '#FAF8F2' } })
      .then((url) => {
        setDataUrl(url);
        const canvas = canvasRef.current;
        if (canvas) {
          QRCode.toCanvas(canvas, payload, { width: 280, margin: 2, color: { dark: '#087A4B', light: '#FAF8F2' } });
        }
      })
      .catch(() => setDataUrl(''));
  }, [open, parcel]);

  const download = () => {
    if (!dataUrl) return;
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `rimtrack-qr-${parcel.trackingNumber}.png`;
    a.click();
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[1000] bg-rim-night/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="rim-card p-6 w-full max-w-sm animate-fadeInUp">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <QrCode className="text-rim-green" size={20} />
            <h3 className="font-bold text-rim-night">QR Code du colis</h3>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-rim-sand/40">
            <X size={20} />
          </button>
        </div>

        <div className="bg-rim-offWhite rounded-xl p-4 flex flex-col items-center">
          <canvas ref={canvasRef} className="rounded-lg" />
          <div className="mt-3 text-center">
            <div className="font-mono font-bold text-rim-night">{parcel.trackingNumber}</div>
            <div className="text-xs text-rim-night/60 mt-1">
              {parcel.originCity} → {parcel.destinationCity}
            </div>
          </div>
        </div>

        <p className="text-xs text-rim-night/50 mt-3 text-center">
          Scannez ce code avec l’espace chauffeur pour mettre à jour le statut.
        </p>

        <div className="flex gap-2 mt-4">
          <button className="rim-btn rim-btn-primary flex-1" onClick={download} disabled={!dataUrl}>
            <Download size={16} /> Télécharger
          </button>
          <button className="rim-btn rim-btn-outline" onClick={onClose}>Fermer</button>
        </div>
      </div>
    </div>
  );
}