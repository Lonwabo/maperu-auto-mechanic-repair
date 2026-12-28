import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, X, ZoomIn } from 'lucide-react';
import type { GalleryCategory } from '../data/gallery';

export interface GalleryGridItem {
  id: string;
  title: string;
  caption: string;
  category: Exclude<GalleryCategory, 'All'>;
  alt: string;
  thumbSrc: string;
  fullSrc: string;
  width: number;
  height: number;
}

export interface GalleryGridProps {
  items: GalleryGridItem[];
  categories: readonly GalleryCategory[];
}

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  const selector = [
    'a[href]',
    'button:not([disabled])',
    '[tabindex]:not([tabindex="-1"])',
  ].join(', ');
  return Array.from(container.querySelectorAll<HTMLElement>(selector)).filter(
    (el) => !el.hasAttribute('disabled') && el.offsetParent !== null,
  );
}

export default function GalleryGrid({ items, categories }: GalleryGridProps) {
  const [activeCategory, setActiveCategory] = useState<GalleryCategory>('All');
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [mounted, setMounted] = useState(false);

  const tileRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const lastClickedIdRef = useRef<string | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const filteredItems = useMemo(() => {
    if (activeCategory === 'All') return items;
    return items.filter((item) => item.category === activeCategory);
  }, [items, activeCategory]);

  const activeItem =
    activeIndex !== null && activeIndex >= 0 && activeIndex < filteredItems.length
      ? filteredItems[activeIndex]
      : null;

  // Close lightbox on Astro ClientRouter page swap
  useEffect(() => {
    const handleBeforeSwap = () => setActiveIndex(null);
    document.addEventListener('astro:before-swap', handleBeforeSwap);
    return () => {
      document.removeEventListener('astro:before-swap', handleBeforeSwap);
    };
  }, []);

  // Lightbox keyboard handling, body scroll lock, focus trap & focus restore
  useEffect(() => {
    if (activeIndex === null) {
      if (wasOpenRef.current) {
        wasOpenRef.current = false;
        const tileId = lastClickedIdRef.current;
        if (tileId) {
          tileRefs.current.get(tileId)?.focus();
        }
      }
      return;
    }

    wasOpenRef.current = true;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const rafId = window.requestAnimationFrame(() => {
      closeButtonRef.current?.focus();
    });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setActiveIndex(null);
        return;
      }

      if (event.key === 'ArrowRight' && filteredItems.length > 1) {
        event.preventDefault();
        setActiveIndex((prev) => (prev === null ? 0 : (prev + 1) % filteredItems.length));
        return;
      }

      if (event.key === 'ArrowLeft' && filteredItems.length > 1) {
        event.preventDefault();
        setActiveIndex((prev) =>
          prev === null ? 0 : (prev - 1 + filteredItems.length) % filteredItems.length,
        );
        return;
      }

      if (event.key === 'Tab' && dialogRef.current) {
        const focusable = getFocusableElements(dialogRef.current);
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        const active = document.activeElement as HTMLElement | null;

        if (event.shiftKey) {
          if (!active || active === first || !dialogRef.current.contains(active)) {
            event.preventDefault();
            last.focus();
          }
        } else if (!active || active === last || !dialogRef.current.contains(active)) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      window.cancelAnimationFrame(rafId);
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [activeIndex, filteredItems.length]);

  const handleCategoryChange = (category: GalleryCategory) => {
    setActiveCategory(category);
    setActiveIndex(null);
  };

  const openLightbox = (index: number, id: string) => {
    lastClickedIdRef.current = id;
    setActiveIndex(index);
  };

  const showPrev = () => {
    if (filteredItems.length <= 1) return;
    setActiveIndex((prev) =>
      prev === null ? 0 : (prev - 1 + filteredItems.length) % filteredItems.length,
    );
  };

  const showNext = () => {
    if (filteredItems.length <= 1) return;
    setActiveIndex((prev) => (prev === null ? 0 : (prev + 1) % filteredItems.length));
  };

  return (
    <div>
      {/* Filter tabs */}
      <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          className="flex flex-wrap gap-2"
          role="group"
          aria-label="Filter gallery by category"
        >
          {categories.map((category) => {
            const isActive = activeCategory === category;
            return (
              <button
                key={category}
                type="button"
                aria-pressed={isActive}
                onClick={() => handleCategoryChange(category)}
                className={`min-h-[44px] border px-4 py-2 text-xs font-semibold tracking-[0.06em] uppercase transition-colors ${
                  isActive
                    ? 'border-[#1A2930] border-b-[3px] border-b-[#009AB4] bg-[#1A2930] text-white dark:border-[#009AB4] dark:bg-[#009AB4] dark:text-[#0B1317]'
                    : 'border-[#DCE4E8] bg-white text-[#1A2930] hover:border-[#009AB4] hover:text-[#007A8F] dark:border-[#263B45] dark:bg-[#16242B] dark:text-[#F4F7F8] dark:hover:border-[#009AB4] dark:hover:text-[#2AC2DC]'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        <p className="text-xs font-semibold tracking-[0.08em] text-[#4A5D66] uppercase dark:text-[#B6C6CE]" aria-live="polite">
          Showing {filteredItems.length} of {items.length}
        </p>
      </div>

      {/* Grid */}
      {filteredItems.length === 0 ? (
        <div className="border border-[#DCE4E8] border-l-4 border-l-[#009AB4] bg-[#F4F7F8] p-6 text-sm text-[#1A2930] dark:border-[#263B45] dark:bg-[#16242B] dark:text-[#F4F7F8]">
          No gallery items found for this category.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredItems.map((item, idx) => (
            <button
              key={item.id}
              ref={(el) => {
                if (el) tileRefs.current.set(item.id, el);
                else tileRefs.current.delete(item.id);
              }}
              type="button"
              onClick={() => openLightbox(idx, item.id)}
              aria-label={`View ${item.title} (${item.category})`}
              className="card-accent-wipe group flex flex-col border border-[#DCE4E8] bg-white text-left transition-colors dark:border-[#263B45] dark:bg-[#16242B]"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F4F7F8] dark:bg-[#0F191E]">
                <img
                  src={item.thumbSrc}
                  alt={item.alt}
                  width={item.width}
                  height={item.height}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                />
                <span
                  aria-hidden="true"
                  className="absolute right-3 bottom-3 inline-flex h-9 w-9 items-center justify-center border border-[#009AB4] bg-[#1A2930]/85 text-white opacity-90 transition-opacity group-hover:opacity-100"
                >
                  <ZoomIn className="h-4 w-4" />
                </span>
              </div>

              <div className="flex flex-1 flex-col justify-between gap-2 p-4">
                <div>
                  <span className="inline-block border border-[#DCE4E8] bg-[#F4F7F8] px-2 py-0.5 text-[10px] font-semibold tracking-[0.08em] text-[#007A8F] uppercase dark:border-[#263B45] dark:bg-[#0F191E] dark:text-[#2AC2DC]">
                    {item.category}
                  </span>
                  <p className="font-heading mt-2 text-base font-bold tracking-[0.02em] text-[#1A2930] uppercase dark:text-[#F4F7F8]">
                    {item.title}
                  </p>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Lightbox modal */}
      {mounted &&
        activeItem &&
        activeIndex !== null &&
        createPortal(
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6" role="presentation">
            {/* Backdrop */}
            <div
              className="fixed inset-0 bg-[#1A2930]/85"
              onClick={() => setActiveIndex(null)}
              aria-hidden="true"
            />

            {/* Dialog */}
            <div
              ref={dialogRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="maperu-lightbox-title"
              className="relative z-10 flex max-h-[92dvh] w-full max-w-4xl flex-col border border-[#4A5D66] border-t-[4px] border-t-[#009AB4] bg-[#1A2930] text-white"
            >
              {/* Top bar */}
              <div className="flex items-center justify-between gap-3 border-b border-[#4A5D66] px-4 py-2.5">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="border border-[#009AB4] bg-[#1A2930] px-2 py-0.5 text-[10px] font-semibold tracking-[0.08em] text-[#009AB4] uppercase">
                    {activeItem.category}
                  </span>
                  <span className="text-xs font-semibold tracking-[0.08em] text-[#DCE4E8]">
                    {activeIndex + 1} / {filteredItems.length}
                  </span>
                </div>
                <button
                  ref={closeButtonRef}
                  type="button"
                  onClick={() => setActiveIndex(null)}
                  aria-label="Close image viewer"
                  className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center border border-[#4A5D66] text-white transition-colors hover:border-[#009AB4] hover:bg-[#007A8F]"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              {/* Image stage */}
              <div className="relative flex min-h-0 flex-1 items-center justify-center bg-[#1A2930] p-2 sm:p-4">
                <img
                  src={activeItem.fullSrc}
                  alt={activeItem.alt}
                  width={activeItem.width}
                  height={activeItem.height}
                  className="max-h-[60dvh] w-auto max-w-full object-contain"
                />

                {filteredItems.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={showPrev}
                      aria-label="Previous image"
                      className="absolute left-2 inline-flex min-h-[44px] min-w-[44px] items-center justify-center border border-[#4A5D66] bg-[#1A2930]/90 text-white transition-colors hover:border-[#009AB4] hover:bg-[#007A8F] sm:left-4"
                    >
                      <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={showNext}
                      aria-label="Next image"
                      className="absolute right-2 inline-flex min-h-[44px] min-w-[44px] items-center justify-center border border-[#4A5D66] bg-[#1A2930]/90 text-white transition-colors hover:border-[#009AB4] hover:bg-[#007A8F] sm:right-4"
                    >
                      <ChevronRight className="h-5 w-5" aria-hidden="true" />
                    </button>
                  </>
                )}
              </div>

              {/* Caption footer */}
              <div className="border-t border-[#4A5D66] bg-[#1A2930] px-4 py-3.5 sm:px-6">
                <p
                  id="maperu-lightbox-title"
                  className="font-heading text-base font-bold tracking-[0.03em] text-white uppercase sm:text-lg"
                >
                  {activeItem.title}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#DCE4E8] sm:text-sm">
                  {activeItem.caption}
                </p>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
