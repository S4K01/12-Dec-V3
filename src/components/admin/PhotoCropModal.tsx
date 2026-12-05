import React, { useEffect, useRef, useState } from 'react';
import { Upload, X } from 'lucide-react';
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
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [urlInput, setUrlInput] = useState(initialUrl);
  const [zoom, setZoom] = useState(1);
  const [focalX, setFocalX] = useState(initialFocalX);
  const [focalY, setFocalY] = useState(initialFocalY);
  const [hasCustomFile, setHasCustomFile] = useState(false);
  const [dragActive, setDragActive] = useState(false);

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
    ctx.lineWidth = 1.75;
    ctx.beginPath();
    ctx.arc(fx, fy, 13, 0, Math.PI * 2);
    ctx.moveTo(fx - 20, fy);
    ctx.lineTo(fx + 20, fy);
    ctx.moveTo(fx, fy - 20);
    ctx.lineTo(fx, fy + 20);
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

  const loadFile = (file?: File | null) => {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setUrlInput(reader.result);
        setHasCustomFile(true);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    loadFile(e.target.files?.[0]);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragActive(false);
    loadFile(e.dataTransfer.files?.[0]);
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const xPct = Math.round(((e.clientX - rect.left) / rect.width) * 100);
    const yPct = Math.round(((e.clientY - rect.top) / rect.height) * 100);
    setFocalX(Math.max(0, Math.min(100, xPct)));
    setFocalY(Math.max(0, Math.min(100, yPct)));
  };

  const handleSaveCropped = () => {
    if ((hasCustomFile || zoom > 1.02) && imgRef.current) {
      try {
        const exportCanvas = document.createElement('canvas');
        exportCanvas.width = 600;
        exportCanvas.height = 750;
        const ctx = exportCanvas.getContext('2d');
        if (ctx) {
          const img = imgRef.current;
          const baseScale = Math.max(600 / img.naturalWidth, 750 / img.naturalHeight);
          const scale = baseScale * zoom;
          const dw = img.naturalWidth * scale;
          const dh = img.naturalHeight * scale;
          const dx = (600 - dw) * (focalX / 100);
          const dy = (750 - dh) * (focalY / 100);
          ctx.drawImage(img, dx, dy, dw, dh);
          const dataUrl = exportCanvas.toDataURL('image/jpeg', 0.9);
          onSave(dataUrl, 50, 30);
          return;
        }
      } catch {
        // Fallback to saving focal point directly
      }
    }
    onSave(urlInput, focalX, focalY);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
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
            {lang === 'ar' ? 'تعديل الصورة وقص البورتريه' : 'Photo Upload, Crop & Focal Point'}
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
              height={500}
              onClick={handleCanvasClick}
              className="w-full rounded-xl border border-[var(--border-strong)] cursor-crosshair bg-[#0B0E17]"
            />
            <div className="text-[11px] text-[var(--text-muted)] mt-2 text-center">
              {lang === 'ar'
                ? 'اضغط مباشرة على الوجه لضبط نقطة التركيز داخل الإطار'
                : 'Click directly on the face to center framing automatically'}
            </div>
          </div>

          <div className="md:col-span-6 space-y-4">
            {/* Drag & Drop Upload Box */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`rounded-xl border-2 border-dashed p-5 text-center transition-colors cursor-pointer ${
                dragActive
                  ? 'border-[var(--gold-400)] bg-[var(--gold-400)]/10'
                  : 'border-[var(--border-subtle)] hover:border-[var(--gold-400)] bg-[var(--bg-elevated)]/40'
              }`}
            >
              <Upload className="w-6 h-6 text-[var(--gold-400)] mx-auto mb-2" />
              <div className="text-xs font-semibold text-[var(--text-primary)]">
                {lang === 'ar' ? 'اسحب الصورة هنا أو اضغط للاختيار' : 'Drop photo here or click to browse'}
              </div>
              <div className="text-[11px] text-[var(--text-muted)] mt-1">PNG · JPG · WEBP</div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>

            <div>
              <label className="block text-xs text-[var(--text-muted)] mb-1">
                {lang === 'ar' ? 'التكبير (Zoom)' : 'Zoom'}: <span className="font-mono-tabular">{zoom.toFixed(2)}x</span>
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
                <label className="block text-xs text-[var(--text-muted)] mb-1">
                  {lang === 'ar' ? 'أفقي X (%)' : 'Horizontal X (%)'}
                </label>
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
                <label className="block text-xs text-[var(--text-muted)] mb-1">
                  {lang === 'ar' ? 'رأسي Y (%)' : 'Vertical Y (%)'}
                </label>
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
                {lang === 'ar' ? 'أو مسار / رابط الصورة' : 'Or Local Path / URL'}
              </label>
              <input
                type="text"
                value={urlInput.startsWith('data:') ? (lang === 'ar' ? '(تم رفع صورة محلية)' : '(Uploaded Local Image)') : urlInput}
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
                {lang === 'ar' ? 'حفظ الصورة' : 'Save Photo'}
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
