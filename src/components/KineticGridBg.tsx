import { useEffect, useRef } from 'react';

export interface KineticGridBgProps {
  variant?: 'hero' | 'dark';
  className?: string;
}

/**
 * Lightweight, engineered moving blueprint grid canvas inspired by React Bits'
 * Squares effect — tailored strictly to MAPERU's industrial teal & charcoal palette.
 * Pauses automatically under prefers-reduced-motion, hidden tabs, or when offscreen.
 */
export default function KineticGridBg({ variant = 'hero', className = '' }: KineticGridBgProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = 0;
    let height = 0;
    let offset = 0;
    let beamProgress = -0.35;
    let rafId = 0;
    let inView = true;
    let isDark = document.documentElement.classList.contains('dark') || variant === 'dark';
    const pointer = { x: -9999, y: -9999, active: false };

    const cellSize = 16;

    const updatePaletteFlag = () => {
      isDark = document.documentElement.classList.contains('dark') || variant === 'dark';
    };

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const drawFrame = (animate: boolean) => {
      if (width === 0 || height === 0) return;

      ctx.clearRect(0, 0, width, height);

      if (animate) {
        offset = (offset + 0.16) % cellSize;
        beamProgress += 0.0018;
        if (beamProgress > 1.35) beamProgress = -0.35;
      }

      const lineColor = isDark
        ? 'rgba(42, 194, 220, 0.055)'
        : 'rgba(26, 41, 48, 0.045)';
      const nodeColor = isDark
        ? 'rgba(42, 194, 220, 0.16)'
        : 'rgba(0, 154, 180, 0.14)';
      const hoverFill = isDark
        ? 'rgba(42, 194, 220, 0.11)'
        : 'rgba(0, 154, 180, 0.08)';
      const hoverBorder = isDark
        ? 'rgba(42, 194, 220, 0.30)'
        : 'rgba(0, 154, 180, 0.26)';
      const beamPeak = isDark
        ? 'rgba(0, 154, 180, 0.11)'
        : 'rgba(0, 154, 180, 0.055)';

      // Precision drifting grid lines
      ctx.strokeStyle = lineColor;
      ctx.lineWidth = 1;
      ctx.beginPath();

      for (let x = -cellSize + offset; x <= width + cellSize; x += cellSize) {
        const px = Math.round(x) + 0.5;
        ctx.moveTo(px, 0);
        ctx.lineTo(px, height);
      }

      for (let y = -cellSize + offset * 0.5; y <= height + cellSize; y += cellSize) {
        const py = Math.round(y) + 0.5;
        ctx.moveTo(0, py);
        ctx.lineTo(width, py);
      }
      ctx.stroke();

      // Subtle drifting crosshair nodes at sparse intersections
      ctx.fillStyle = nodeColor;
      const step = cellSize * 4;
      const shiftX = offset % step;
      const shiftY = (offset * 0.5) % step;
      for (let x = -step + shiftX; x <= width + step; x += step) {
        for (let y = -step + shiftY; y <= height + step; y += step) {
          ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, 3, 3);
        }
      }

      // Pointer-tracked cell highlight (desktop hover)
      if (pointer.active) {
        const cellX = Math.floor((pointer.x - offset) / cellSize) * cellSize + offset;
        const cellY =
          Math.floor((pointer.y - offset * 0.5) / cellSize) * cellSize + offset * 0.5;
        ctx.fillStyle = hoverFill;
        ctx.strokeStyle = hoverBorder;
        ctx.lineWidth = 1;
        ctx.fillRect(cellX, cellY, cellSize, cellSize);
        ctx.strokeRect(cellX + 0.5, cellY + 0.5, cellSize - 1, cellSize - 1);
      }

      // Slow diagonal precision beam echoing MAPERU flyer angles
      if (animate) {
        const beamX = beamProgress * (width + height * 0.6) - height * 0.3;
        const grad = ctx.createLinearGradient(beamX - 180, 0, beamX + 180, 0);
        grad.addColorStop(0, 'rgba(0, 154, 180, 0)');
        grad.addColorStop(0.5, beamPeak);
        grad.addColorStop(1, 'rgba(0, 154, 180, 0)');

        ctx.save();
        ctx.transform(1, 0, -0.32, 1, 0, 0);
        ctx.fillStyle = grad;
        ctx.fillRect(beamX - 180, 0, 360, height);
        ctx.restore();
      }
    };

    const tick = () => {
      if (!inView || document.hidden) {
        rafId = 0;
        return;
      }
      drawFrame(true);
      rafId = window.requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (prefersReduced || rafId !== 0 || !inView || document.hidden) return;
      rafId = window.requestAnimationFrame(tick);
    };

    const stopLoop = () => {
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const parent = canvas.parentElement;
    const handlePointerMove = (e: PointerEvent) => {
      if (!parent || e.pointerType === 'touch') return;
      const rect = parent.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
      pointer.active = true;
      if (prefersReduced) drawFrame(false);
    };

    const handlePointerLeave = () => {
      pointer.active = false;
      if (prefersReduced) drawFrame(false);
    };

    const handleThemeChange = () => {
      updatePaletteFlag();
      if (prefersReduced || !rafId) drawFrame(false);
    };

    const handleVisibility = () => {
      if (document.hidden) {
        stopLoop();
      } else {
        startLoop();
      }
    };

    resize();
    updatePaletteFlag();
    drawFrame(!prefersReduced);
    startLoop();

    const ro = new ResizeObserver(() => {
      resize();
      if (prefersReduced || !rafId) drawFrame(false);
    });
    if (parent) {
      ro.observe(parent);
      parent.addEventListener('pointermove', handlePointerMove, { passive: true });
      parent.addEventListener('pointerleave', handlePointerLeave, { passive: true });
    }

    const io = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        if (inView) {
          startLoop();
        } else {
          stopLoop();
        }
      },
      { threshold: 0.01 },
    );
    io.observe(canvas);

    const mo = new MutationObserver(handleThemeChange);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

    window.addEventListener('maperu-theme-change', handleThemeChange);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      stopLoop();
      ro.disconnect();
      io.disconnect();
      mo.disconnect();
      if (parent) {
        parent.removeEventListener('pointermove', handlePointerMove);
        parent.removeEventListener('pointerleave', handlePointerLeave);
      }
      window.removeEventListener('maperu-theme-change', handleThemeChange);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [variant]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
    />
  );
}
