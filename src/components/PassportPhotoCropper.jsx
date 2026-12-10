import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  Upload,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Check,
  Move,
  Camera,
  RefreshCw,
} from 'lucide-react';

const OUTPUT_WIDTH = 420;
const OUTPUT_HEIGHT = 540; // Exact 3.5 : 4.5 passport ratio
const MAX_BYTES = 300 * 1024; // 300 KB limit

function clamp(val, min, max) {
  return Math.min(Math.max(val, min), max);
}

function canvasToJpegBlob(canvas, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Failed to encode JPEG image'));
      },
      'image/jpeg',
      quality
    );
  });
}

export default function PassportPhotoCropper({
  croppedPreviewUrl,
  croppedSizeBytes,
  onCropComplete,
  onClear,
  error,
}) {
  const fileInputRef = useRef(null);
  const canvasRef = useRef(null);
  const imageRef = useRef(null);
  const dragRef = useRef({
    active: false,
    startX: 0,
    startY: 0,
    originOffsetX: 0,
    originOffsetY: 0,
  });

  const [sourceUrl, setSourceUrl] = useState(null);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isExporting, setIsExporting] = useState(false);
  const [localError, setLocalError] = useState('');

  useEffect(() => {
    return () => {
      if (sourceUrl) URL.revokeObjectURL(sourceUrl);
    };
  }, [sourceUrl]);

  const computeGeometry = useCallback((img, currentZoom, currentOffset) => {
    const baseScale = Math.max(
      OUTPUT_WIDTH / img.naturalWidth,
      OUTPUT_HEIGHT / img.naturalHeight
    );
    const scale = baseScale * currentZoom;
    const drawW = img.naturalWidth * scale;
    const drawH = img.naturalHeight * scale;
    const maxOffsetX = Math.max(0, (drawW - OUTPUT_WIDTH) / 2);
    const maxOffsetY = Math.max(0, (drawH - OUTPUT_HEIGHT) / 2);

    const clampedX = clamp(currentOffset.x, -maxOffsetX, maxOffsetX);
    const clampedY = clamp(currentOffset.y, -maxOffsetY, maxOffsetY);

    return {
      drawW,
      drawH,
      clampedX,
      clampedY,
      drawX: (OUTPUT_WIDTH - drawW) / 2 + clampedX,
      drawY: (OUTPUT_HEIGHT - drawH) / 2 + clampedY,
    };
  }, []);

  const drawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const img = imageRef.current;
    if (!canvas || !img || !imageLoaded) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = OUTPUT_WIDTH;
    canvas.height = OUTPUT_HEIGHT;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, OUTPUT_WIDTH, OUTPUT_HEIGHT);

    const { drawX, drawY, drawW, drawH } = computeGeometry(img, zoom, offset);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, drawX, drawY, drawW, drawH);
  }, [imageLoaded, zoom, offset, computeGeometry]);

  useEffect(() => {
    drawCanvas();
  }, [drawCanvas]);

  const handleFileSelect = (file) => {
    setLocalError('');
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setLocalError('Please select a valid image file (JPG, PNG, or WebP).');
      return;
    }

    if (file.size > 15 * 1024 * 1024) {
      setLocalError('Source image must be under 15 MB.');
      return;
    }

    if (sourceUrl) URL.revokeObjectURL(sourceUrl);
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      imageRef.current = img;
      setSourceUrl(objectUrl);
      setZoom(1);
      setOffset({ x: 0, y: 0 });
      setImageLoaded(true);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      setLocalError('Could not load the selected image. Try another photo.');
    };
    img.src = objectUrl;
  };

  const handleInputChange = (e) => {
    const file = e.target.files?.[0];
    if (file) handleFileSelect(file);
    e.target.value = '';
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) handleFileSelect(file);
  };

  const handlePointerDown = (e) => {
    if (!imageLoaded) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      originOffsetX: offset.x,
      originOffsetY: offset.y,
    };
  };

  const handlePointerMove = (e) => {
    if (!dragRef.current.active || !imageRef.current || !canvasRef.current) return;

    const rect = canvasRef.current.getBoundingClientRect();
    const scaleToOutput = OUTPUT_WIDTH / (rect.width || OUTPUT_WIDTH);
    const dx = (e.clientX - dragRef.current.startX) * scaleToOutput;
    const dy = (e.clientY - dragRef.current.startY) * scaleToOutput;

    const next = computeGeometry(imageRef.current, zoom, {
      x: dragRef.current.originOffsetX + dx,
      y: dragRef.current.originOffsetY + dy,
    });

    setOffset({ x: next.clampedX, y: next.clampedY });
  };

  const handlePointerUp = (e) => {
    if (dragRef.current.active) {
      dragRef.current.active = false;
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore
      }
    }
  };

  const handleZoomChange = (nextZoomVal) => {
    const clampedZoom = clamp(Number(nextZoomVal), 1, 3);
    setZoom(clampedZoom);
    if (imageRef.current) {
      const next = computeGeometry(imageRef.current, clampedZoom, offset);
      setOffset({ x: next.clampedX, y: next.clampedY });
    }
  };

  const handleResetCrop = () => {
    setZoom(1);
    setOffset({ x: 0, y: 0 });
  };

  const handleConfirmCrop = async () => {
    if (!imageRef.current) return;
    setIsExporting(true);
    setLocalError('');

    try {
      const exportCanvas = document.createElement('canvas');
      exportCanvas.width = OUTPUT_WIDTH;
      exportCanvas.height = OUTPUT_HEIGHT;
      const ctx = exportCanvas.getContext('2d');

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, OUTPUT_WIDTH, OUTPUT_HEIGHT);

      const { drawX, drawY, drawW, drawH } = computeGeometry(
        imageRef.current,
        zoom,
        offset
      );
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(imageRef.current, drawX, drawY, drawW, drawH);

      const qualities = [0.85, 0.78, 0.7, 0.6, 0.5];
      let finalBlob = null;

      for (const q of qualities) {
        const candidate = await canvasToJpegBlob(exportCanvas, q);
        finalBlob = candidate;
        if (candidate.size <= MAX_BYTES) break;
      }

      if (!finalBlob || finalBlob.size > MAX_BYTES) {
        setLocalError(
          'Compressed image still exceeds 300 KB. Please choose another photo.'
        );
        return;
      }

      const previewUrl = URL.createObjectURL(finalBlob);
      onCropComplete(finalBlob, previewUrl);
    } catch (err) {
      setLocalError(err?.message || 'Failed to process cropped photo.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleChangePhoto = () => {
    onClear();
    setImageLoaded(false);
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    if (sourceUrl) {
      URL.revokeObjectURL(sourceUrl);
      setSourceUrl(null);
    }
  };

  const displayError = localError || error;

  // State 1: Cropped final photo ready
  if (croppedPreviewUrl) {
    return (
      <div className="rounded-xl border border-slate-200 bg-[#FAFAFA] p-5 dark:border-slate-700 dark:bg-[#1B1F27]">
        <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-start">
          <div className="relative overflow-hidden rounded-lg border-2 border-[#111111] bg-white shadow-md dark:border-slate-600">
            <img
              src={croppedPreviewUrl}
              alt="Cropped passport preview"
              className="h-[216px] w-[168px] object-cover"
            />
            <span className="absolute bottom-1.5 right-1.5 rounded bg-[#111111] px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
              3.5:4.5
            </span>
          </div>

          <div className="flex-1 text-center sm:text-left">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-300">
              <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              Passport Photo Locked
            </div>
            <p className="mt-3 text-sm font-medium text-[#111111] dark:text-slate-100">
              Formatted to{' '}
              <span className="font-mono font-bold">420 × 540 px</span> JPEG
              {croppedSizeBytes ? (
                <>
                  {' '}
                  (
                  <span className="font-mono font-bold">
                    {Math.round(croppedSizeBytes / 1024)} KB
                  </span>
                  )
                </>
              ) : null}
              .
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Ensure your face is centered and clearly lit for official paddock passes.
            </p>

            <div className="mt-4 flex flex-wrap justify-center gap-2.5 sm:justify-start">
              {sourceUrl && (
                <button
                  type="button"
                  onClick={() => onClear()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-[#111111] transition hover:border-[#111111] dark:border-slate-600 dark:bg-[#14171D] dark:text-slate-100 dark:hover:border-slate-400"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Adjust Crop
                </button>
              )}
              <button
                type="button"
                onClick={handleChangePhoto}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#111111] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[#262626] dark:bg-slate-800 dark:hover:bg-slate-700"
              >
                <Upload className="h-3.5 w-3.5" />
                Upload Different Photo
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // State 2: Interactive Cropper active
  if (imageLoaded && sourceUrl) {
    return (
      <div className="rounded-xl border border-slate-200 bg-[#FAFAFA] p-5 dark:border-slate-700 dark:bg-[#1B1F27]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="font-display text-xl text-[#111111] dark:text-white">
              ALIGN PASSPORT PHOTO (3.5 : 4.5)
            </h4>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Drag to position your head &amp; shoulders inside the alignment guide.
            </p>
          </div>
          <button
            type="button"
            onClick={handleChangePhoto}
            className="text-xs font-bold text-[#E63214] underline underline-offset-4 hover:text-[#C8270D]"
          >
            Choose another image
          </button>
        </div>

        <div className="flex flex-col items-center gap-6 md:flex-row md:items-start">
          {/* Interactive Canvas */}
          <div className="relative select-none">
            <div
              className="relative touch-none cursor-grab overflow-hidden rounded-lg border-2 border-[#E63214] bg-white shadow-xl active:cursor-grabbing"
              style={{ width: '252px', height: '324px' }}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
            >
              <canvas ref={canvasRef} className="block h-full w-full" />

              {/* Head-and-shoulders alignment guide */}
              <svg
                viewBox="0 0 420 540"
                className="pointer-events-none absolute inset-0 h-full w-full"
                aria-hidden="true"
              >
                <path
                  d="M16 44 V16 H44 M376 16 H404 V44 M16 496 V524 H44 M376 524 H404 V496"
                  fill="none"
                  stroke="#E63214"
                  strokeWidth="4"
                />
                <ellipse
                  cx="210"
                  cy="195"
                  rx="84"
                  ry="110"
                  fill="none"
                  stroke="rgba(17, 17, 17, 0.7)"
                  strokeWidth="2.5"
                  strokeDasharray="8 6"
                />
                <line
                  x1="138"
                  y1="185"
                  x2="282"
                  y2="185"
                  stroke="rgba(17, 17, 17, 0.45)"
                  strokeWidth="1.5"
                  strokeDasharray="4 4"
                />
                <path
                  d="M55 540 C65 410, 125 355, 210 355 C295 355, 355 410, 365 540"
                  fill="none"
                  stroke="rgba(17, 17, 17, 0.65)"
                  strokeWidth="2.5"
                  strokeDasharray="8 6"
                />
              </svg>

              <div className="pointer-events-none absolute bottom-2 left-1/2 flex -translate-x-1/2 items-center gap-1 whitespace-nowrap rounded-full bg-[#111111] px-3 py-0.5 text-[10px] font-bold text-white">
                <Move className="h-3 w-3 text-[#E63214]" />
                Drag to pan
              </div>
            </div>
          </div>

          {/* Controls */}
          <div className="w-full flex-1 space-y-4">
            <div className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-[#14171D]">
              <div className="mb-2 flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 font-bold text-[#111111] dark:text-slate-100">
                  <ZoomIn className="h-3.5 w-3.5 text-[#E63214]" />
                  Zoom Level
                </span>
                <span className="rounded border border-[#FBD5CE] bg-[#FEF3F1] px-1.5 py-0.5 font-mono font-bold text-[#E63214] dark:border-[#E63214]/40 dark:bg-[#E63214]/15 dark:text-[#FF6B52]">
                  {zoom.toFixed(2)}x
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => handleZoomChange(zoom - 0.15)}
                  className="rounded-md border border-slate-200 bg-[#FAFAFA] p-1.5 text-[#111111] hover:bg-[#111111] hover:text-white dark:border-slate-700 dark:bg-[#0F1217] dark:text-slate-200 dark:hover:bg-[#E63214]"
                  title="Zoom out"
                >
                  <ZoomOut className="h-3.5 w-3.5" />
                </button>
                <input
                  type="range"
                  min="1"
                  max="3"
                  step="0.01"
                  value={zoom}
                  onChange={(e) => handleZoomChange(e.target.value)}
                  className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-[#E63214] dark:bg-slate-700"
                />
                <button
                  type="button"
                  onClick={() => handleZoomChange(zoom + 0.15)}
                  className="rounded-md border border-slate-200 bg-[#FAFAFA] p-1.5 text-[#111111] hover:bg-[#111111] hover:text-white dark:border-slate-700 dark:bg-[#0F1217] dark:text-slate-200 dark:hover:bg-[#E63214]"
                  title="Zoom in"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <ul className="space-y-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
              <li>• Plain light background preferred (no sunglasses or caps).</li>
              <li>• Center face inside the dashed oval and shoulders below.</li>
              <li>• Output locked to 420×540 px JPEG under 300 KB.</li>
            </ul>

            <div className="flex flex-wrap gap-2.5 pt-1">
              <button
                type="button"
                onClick={handleConfirmCrop}
                disabled={isExporting}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#E63214] px-5 py-3 font-display text-lg text-white shadow-md transition hover:bg-[#C8270D] active:bg-[#A81F09] disabled:opacity-60"
              >
                <Check className="h-4 w-4 stroke-[2.5]" />
                {isExporting ? 'PROCESSING...' : 'CONFIRM & CROP PHOTO'}
              </button>
              <button
                type="button"
                onClick={handleResetCrop}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-bold text-[#111111] transition hover:border-[#111111] dark:border-slate-600 dark:bg-[#14171D] dark:text-slate-100 dark:hover:border-slate-400"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
            </div>
          </div>
        </div>

        {displayError && (
          <p className="mt-3 text-xs font-bold text-rose-600 dark:text-rose-400">{displayError}</p>
        )}
      </div>
    );
  }

  // State 3: Initial upload dropzone
  return (
    <div>
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        className={`group flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-10 text-center transition duration-300 ${
          displayError
            ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/30'
            : 'border-slate-300 bg-[#FAFAFA] hover:border-[#E63214] hover:bg-white dark:border-slate-700 dark:bg-[#1B1F27] dark:hover:border-[#E63214] dark:hover:bg-[#14171D]'
        }`}
      >
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#111111] text-white transition duration-300 group-hover:scale-105 group-hover:bg-[#E63214] dark:bg-slate-800">
          <Camera className="h-6 w-6" />
        </div>
        <p className="font-display text-xl text-[#111111] dark:text-white">
          UPLOAD PASSPORT-STYLE PHOTOGRAPH
        </p>
        <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
          Click to browse or drag &amp; drop a JPG / PNG photo. You&apos;ll crop it to 3.5:4.5 next.
        </p>
        <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#E63214] px-4 py-2 text-xs font-bold text-white shadow-xs transition group-hover:bg-[#C8270D]">
          <Upload className="h-3.5 w-3.5" />
          Select Photo
        </span>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleInputChange}
          className="hidden"
        />
      </div>

      {displayError && (
        <p className="mt-2 text-xs font-bold text-rose-600 dark:text-rose-400">{displayError}</p>
      )}
    </div>
  );
}
