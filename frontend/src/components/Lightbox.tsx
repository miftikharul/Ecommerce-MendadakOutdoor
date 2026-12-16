'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';

interface LightboxProps {
  images: string[];
  index: number;
  alt: string;
  onClose: () => void;
  onIndexChange: (index: number) => void;
}

const SWIPE_THRESHOLD_PX = 50;
const ZOOM_SCALE = 2;

// Foto layar penuh: panah dan geser untuk berpindah, klik pada foto untuk memperbesar 2x.
export default function Lightbox({ images, index, alt, onClose, onIndexChange }: LightboxProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const touchStartX = useRef<number | null>(null);
  const pendingFocalPoint = useRef<{ x: number; y: number } | null>(null);
  const [zoomed, setZoomed] = useState(false);

  const hasPrev = index > 0;
  const hasNext = index < images.length - 1;

  const goTo = (next: number) => {
    setZoomed(false);
    onIndexChange(next);
  };

  // Kunci scroll halaman dan kembalikan fokus ke pemicu saat ditutup.
  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus();
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
        return;
      }
      if (event.key === 'ArrowLeft' && index > 0) {
        setZoomed(false);
        onIndexChange(index - 1);
        return;
      }
      if (event.key === 'ArrowRight' && index < images.length - 1) {
        setZoomed(false);
        onIndexChange(index + 1);
        return;
      }
      if (event.key === 'Tab') {
        const focusable = dialogRef.current?.querySelectorAll<HTMLElement>('button:not([disabled])');
        if (!focusable || focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [index, images.length, onClose, onIndexChange]);

  // Setelah diperbesar, geser area lihat agar titik yang diklik berada di tengah.
  useLayoutEffect(() => {
    const stage = stageRef.current;
    const focal = pendingFocalPoint.current;
    if (!zoomed || !stage || !focal) return;

    stage.scrollLeft = focal.x * stage.clientWidth * ZOOM_SCALE - stage.clientWidth / 2;
    stage.scrollTop = focal.y * stage.clientHeight * ZOOM_SCALE - stage.clientHeight / 2;
    pendingFocalPoint.current = null;
  }, [zoomed]);

  const handleImageClick = (event: React.MouseEvent<HTMLImageElement>) => {
    if (zoomed) {
      setZoomed(false);
      return;
    }
    const rect = event.currentTarget.getBoundingClientRect();
    pendingFocalPoint.current = {
      x: (event.clientX - rect.left) / rect.width,
      y: (event.clientY - rect.top) / rect.height,
    };
    setZoomed(true);
  };

  const handleTouchStart = (event: React.TouchEvent) => {
    touchStartX.current = zoomed ? null : event.touches[0].clientX;
  };

  const handleTouchEnd = (event: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const deltaX = event.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;

    if (deltaX > SWIPE_THRESHOLD_PX && hasPrev) goTo(index - 1);
    else if (deltaX < -SWIPE_THRESHOLD_PX && hasNext) goTo(index + 1);
  };

  const navButtonClass =
    'absolute top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/60 text-white transition hover:bg-black/80 focus:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:hidden cursor-pointer';

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={`Foto ${alt}`}
      className="fixed inset-0 z-[60] flex flex-col bg-black/95"
    >
      <div className="flex items-center justify-between px-4 py-3 text-xs text-slate-300">
        <span>
          Foto {index + 1} dari {images.length}
        </span>
        <button
          ref={closeButtonRef}
          type="button"
          onClick={onClose}
          aria-label="Tutup foto"
          className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="relative min-h-0 flex-1" onTouchStart={handleTouchStart} onTouchEnd={handleTouchEnd}>
        <button
          type="button"
          onClick={() => goTo(index - 1)}
          disabled={!hasPrev}
          aria-label="Foto sebelumnya"
          className={`${navButtonClass} left-3`}
        >
          <ChevronLeft className="h-6 w-6" />
        </button>

        <div ref={stageRef} className={`h-full w-full ${zoomed ? 'overflow-auto' : 'overflow-hidden'}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={images[index]}
            alt={`${alt} - foto ${index + 1}`}
            onClick={handleImageClick}
            draggable={false}
            style={zoomed ? { width: `${ZOOM_SCALE * 100}%`, height: `${ZOOM_SCALE * 100}%`, maxWidth: 'none' } : undefined}
            className={`object-contain ${zoomed ? 'cursor-zoom-out' : 'h-full w-full cursor-zoom-in'}`}
          />
        </div>

        <button
          type="button"
          onClick={() => goTo(index + 1)}
          disabled={!hasNext}
          aria-label="Foto berikutnya"
          className={`${navButtonClass} right-3`}
        >
          <ChevronRight className="h-6 w-6" />
        </button>
      </div>

      <p className="px-4 py-3 text-center text-[11px] text-slate-400">
        Klik foto untuk memperbesar. Geser atau gunakan panah untuk berpindah foto.
      </p>
    </div>
  );
}
