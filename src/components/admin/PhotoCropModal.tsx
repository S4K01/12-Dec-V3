import React, { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import type { Lang } from '../../types';

interface PhotoCropModalProps {
  open: boolean;
  initialUrl: string;
  initialFocalX: number;
  initialFocalY: number;
  lang: Lang;
  onClose: () => void;
  onSave: (photoUrl: string, focalX: number, focalY: number) => void;
}

export const PhotoCropModal: React.FC<PhotoCropModalProps> = ({
  open,
  initialUrl,
  initialFocalX,
  initialFocalY,
  lang,
  onClose,
  onSave,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [urlInput, setUrlInput] = useState(initialUrl);
  const [zoom, setZoom] = useState(1);
  const [focalX, setFocalX] = useState(initialFocalX);
  const [focalY, setFocalY] = useState(initialFocalY);
  const [hasCustomFile, setHasCustomFile] = useState(false);

  useEffect(() => {
    setUrlInput(initialUrl);
    setFocalX(initialFocalX);
    setFocalY(initialFocalY);
    setZoom(1);
    setHasCustomFile(false);
  }, [initialUrl, initialFocalX, initialFocalY, open]);

  const redraw = () => {
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const cw = canvas.width;
    const ch = canvas.height;
    ctx.fillStyle = '#0B0E17';
    ctx.fillRect(0, 0, cw, ch);

    if (img && img.complete && img.naturalWidth > 0) {
      const baseScale = Math.max(cw / img.naturalWidth, ch / img.naturalHeight);
      const scale = baseScale * zoom;
      const dw = img.naturalWidth * scale;
      const dh = img.naturalHeight * scale;
      const dx = (cw - dw) * (focalX / 100);
      const dy = (ch - dh) * (focalY / 100);
      ctx.drawImage(img, dx, dy, dw, dh);
    }

    // Subtle focal-point crosshair guide
    const fx = (focalX / 100) * cw;
    const fy = (focalY / 100) * ch;
    ctx.strokeStyle = '#D4AF37';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(fx, fy, 12, 0, Math.PI * 2);
    ctx.moveTo(fx - 18, fy);
    ctx.lineTo(fx + 18, fy);
    ctx.moveTo(fx, fy - 18);
    ctx.lineTo(fx, fy + 18);
    ctx.stroke();
  };

  useEffect(() => {
    if (!open || !urlInput) return;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      imgRef.current = img;
      redraw();
    };
    img.src = urlInput;
  }, [urlInput, open]);

  useEffect(() => {
    if (open) redraw();
  }, [zoom, focalX, focalY, open]);

  if (!open) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setUrlInput(reader.result);
        setHasCustomFile(true);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const xPct = Math.round(((e.clientX - rect.left) / rect.width) * 100);
    const yPct = Math.round(((e.clientY - rect.top) / rect.height) * 100);
    setFocalX(Math.max(0, Math.min(100, xPct)));
    setFocalY(Math.max(0, Math.min(100, yPct)));
  };

  const handleSaveCropped = () => {
    if (hasCustomFile && imgRef.current) {
      const exportCanvas = document.createElement('canvas');
      exportCanvas.width = 480;
      exportCanvas.height = 580;
      const ctx = exportCanvas.getContext('2d');
      if (ctx) {
        const img = imgRef.current;
        const baseScale = Math.max(480 / img.naturalWidth, 580 / img.naturalHeight);
        const scale = baseScale * zoom;
        const dw = img.naturalWidth * scale;
        const dh = img.naturalHeight * scale;
        const dx = (480 - dw) * (focalX / 100);
        const dy = (580 - dh) * (focalY / 100);
        ctx.drawImage(img, dx, dy, dw, dh);
        const dataUrl = exportCanvas.toDataURL('image/jpeg', 0.88);
        onSave(dataUrl, 50, 30);
        return;
      }
    }
    onSave(urlInput, focalX, focalY);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl rounded-2xl surface-panel border-[var(--border-strong)] p-6 space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-4">
          <h3 className="font-display text-xl font-bold text-[var(--text-primary)]">
            {lang === 'ar' ? 'استوديو قص الصور ونقطة التركيز' : 'Canvas Photo Crop & Focal-Point Studio'}
          </h3>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg surface-elevated cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          <div className="md:col-span-6">
            <canvas
              ref={canvasRef}
              width={400}
              height={480}
              onClick={handleCanvasClick}
              className="w-full rounded-xl border border-[var(--border-strong)] cursor-crosshair bg-[#0B0E17]"
            />
            <div className="text-[11px] text-[var(--text-muted)] mt-2 text-center">
              {lang === 'ar' ? 'انقر فوق الوجه لتثبيت نقطة التركيز تلقائياً' : 'Click directly on the eyes/face to lock focal point'}
            </div>
          </div>

          <div className="md:col-span-6 space-y-4">
            <div>
              <label className="block text-xs text-[var(--text-muted)] mb-1">
                {lang === 'ar' ? 'رفع صورة من جهازك (PNG / JPG / WEBP)' : 'Upload Portrait File (PNG / JPG / WEBP)'}
              </label>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                onChange={handleFileChange}
                className="w-full text-xs text-[var(--text-secondary)] file:me-3 file:px-3 file:py-1.5 file:rounded-lg file:border-0 file:bg-[var(--bg-elevated)] file:text-[var(--text-primary)]"
              />
            </div>

            <div>
              <label className="block text-xs text-[var(--text-muted)] mb-1">
                {lang === 'ar' ? 'التكبير' : 'Zoom'}: <span className="font-mono-tabular">{zoom.toFixed(2)}x</span>
              </label>
              <input
                type="range"
                min={1}
                max={2.6}
                step={0.05}
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                className="w-full accent-[var(--gold-400)]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[var(--text-muted)] mb-1">Focal X (%)</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={focalX}
                  onChange={(e) => setFocalX(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs text-[var(--text-muted)] mb-1">Focal Y (%)</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={focalY}
                  onChange={(e) => setFocalY(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] tabular-nums"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-[var(--text-muted)] mb-1">
                {lang === 'ar' ? 'أو مسار محلي / رابط صورة' : 'Or Local Path / Image URL'}
              </label>
              <input
                type="text"
                value={urlInput.startsWith('data:') ? '(Uploaded Local Cropped Image)' : urlInput}
                onChange={(e) => {
                  setHasCustomFile(false);
                  setUrlInput(e.target.value);
                }}
                className="w-full px-3 py-2 rounded-lg text-xs bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
              />
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={handleSaveCropped}
                className="flex-1 py-2.5 rounded-lg text-xs font-semibold bg-gold-solid cursor-pointer"
              >
                {lang === 'ar' ? 'حفظ البورتريه ونقطة التركيز' : 'Save Portrait & Focal Point'}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-lg text-xs surface-elevated cursor-pointer"
              >
                {lang === 'ar' ? 'إلغاء' : 'Cancel'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
