import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  CalendarCheck,
  ChevronRight,
  MapPin,
  Menu,
  MessageSquare,
  Phone,
  X,
} from 'lucide-react';
import { SITE, buildWhatsAppUrl, type NavItem } from '../data/site';

export interface MobileNavDrawerProps {
  navLinks: NavItem[];
  currentPath: string;
}

function normalizePath(path: string): string {
  if (!path || path === '/') return '/';
  return path.replace(/\/+$/, '');
}

function isLinkActive(href: string, currentPath: string): boolean {
  const normCurrent = normalizePath(currentPath);
  const normHref = normalizePath(href);
  if (normHref === '/') return normCurrent === '/';
  return normCurrent === normHref || normCurrent.startsWith(`${normHref}/`);
}

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  const selector = [
    'a[href]',
    'button:not([disabled])',
    'input:not([disabled])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[tabindex]:not([tabindex="-1"])',
  ].join(', ');
  return Array.from(container.querySelectorAll<HTMLElement>(selector)).filter(
    (el) => !el.hasAttribute('disabled') && el.offsetParent !== null,
  );
}

export default function MobileNavDrawer({ navLinks, currentPath }: MobileNavDrawerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Close drawer on Astro ClientRouter page swaps
  useEffect(() => {
    const handleBeforeSwap = () => setIsOpen(false);
    document.addEventListener('astro:before-swap', handleBeforeSwap);
    return () => {
      document.removeEventListener('astro:before-swap', handleBeforeSwap);
    };
  }, []);

  // Lock body scroll, manage focus, handle Escape and Tab focus trap
  useEffect(() => {
    if (!isOpen) {
      if (wasOpenRef.current) {
        wasOpenRef.current = false;
        triggerRef.current?.focus();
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
        setIsOpen(false);
        return;
      }

      if (event.key === 'Tab' && panelRef.current) {
        const focusable = getFocusableElements(panelRef.current);
        if (focusable.length === 0) return;

        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        const active = document.activeElement as HTMLElement | null;

        if (event.shiftKey) {
          if (!active || active === first || !panelRef.current.contains(active)) {
            event.preventDefault();
            last.focus();
          }
        } else if (!active || active === last || !panelRef.current.contains(active)) {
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
  }, [isOpen]);

  const primaryWaHref = buildWhatsAppUrl(
    `Hi ${SITE.businessName}, I would like to inquire about a repair in ${SITE.location.display}.`,
    SITE.phones.primary,
  );
  const secondaryWaHref = buildWhatsAppUrl(
    `Hi ${SITE.businessName}, I would like to inquire about a repair in ${SITE.location.display}.`,
    SITE.phones.secondary,
  );

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setIsOpen(true)}
        aria-expanded={isOpen}
        aria-controls="mobile-nav-drawer"
        aria-label="Open menu"
        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center border border-[#DCE4E8] bg-white text-[#1A2930] transition-colors hover:border-[#009AB4] hover:text-[#007A8F] md:hidden dark:border-[#263B45] dark:bg-[#16242B] dark:text-[#F4F7F8] dark:hover:border-[#009AB4] dark:hover:text-[#2AC2DC]"
      >
        <Menu className="h-5 w-5" aria-hidden="true" />
      </button>

      {mounted &&
        isOpen &&
        createPortal(
          <div className="fixed inset-0 z-50 md:hidden" role="presentation">
            {/* Backdrop */}
            <div
              className="fixed inset-0 bg-[#1A2930]/65 transition-opacity"
              onClick={() => setIsOpen(false)}
              aria-hidden="true"
            />

            {/* Slide-over panel */}
            <div
              ref={panelRef}
              id="mobile-nav-drawer"
              role="dialog"
              aria-modal="true"
              aria-label="Mobile navigation"
              className="fixed inset-y-0 right-0 flex w-[min(100vw,340px)] flex-col border-l-2 border-[#009AB4] bg-white text-[#1A2930] dark:bg-[#0F191E] dark:text-[#F4F7F8]"
            >
              {/* Drawer header */}
              <div className="flex items-center justify-between border-b-[3px] border-[#009AB4] bg-[#1A2930] px-4 py-3 text-white dark:bg-[#0B1317]">
                <div className="min-w-0">
                  <p className="font-heading text-sm font-bold tracking-[0.06em] uppercase">
                    {SITE.businessName}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-[11px] font-medium text-[#DCE4E8]">
                    <MapPin className="h-3 w-3 shrink-0 text-[#009AB4]" aria-hidden="true" />
                    <span className="truncate">{SITE.location.display}</span>
                  </p>
                </div>
                <button
                  ref={closeButtonRef}
                  type="button"
                  onClick={() => setIsOpen(false)}
                  aria-label="Close menu"
                  className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center border border-[#4A5D66] bg-[#1A2930] text-white transition-colors hover:border-[#009AB4] hover:bg-[#007A8F]"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              {/* Navigation links */}
              <div className="flex-1 overflow-y-auto px-4 py-5">
                <p className="mb-2 text-[11px] font-semibold tracking-[0.12em] text-[#4A5D66] uppercase dark:text-[#B6C6CE]">
                  Navigation
                </p>
                <nav aria-label="Mobile primary navigation" className="divide-y divide-[#DCE4E8] border-y border-[#DCE4E8] dark:divide-[#263B45] dark:border-[#263B45]">
                  {navLinks.map((link) => {
                    const active = isLinkActive(link.href, currentPath);
                    return (
                      <a
                        key={link.href}
                        href={link.href}
                        aria-current={active ? 'page' : undefined}
                        onClick={() => setIsOpen(false)}
                        className={`flex min-h-[48px] items-center justify-between px-2 py-3 text-sm font-semibold tracking-[0.06em] uppercase transition-colors ${
                          active
                            ? 'border-l-4 border-[#009AB4] bg-[#F4F7F8] pl-3 text-[#007A8F] dark:bg-[#16242B] dark:text-[#2AC2DC]'
                            : 'text-[#1A2930] hover:bg-[#F4F7F8] hover:text-[#007A8F] dark:text-[#F4F7F8] dark:hover:bg-[#16242B] dark:hover:text-[#2AC2DC]'
                        }`}
                      >
                        <span>{link.label}</span>
                        <ChevronRight
                          className={`h-4 w-4 shrink-0 ${active ? 'text-[#009AB4] dark:text-[#2AC2DC]' : 'text-[#4A5D66] dark:text-[#B6C6CE]'}`}
                          aria-hidden="true"
                        />
                      </a>
                    );
                  })}
                </nav>

                {/* Primary booking CTA */}
                <div className="mt-5">
                  <a
                    href="/contact#booking-wizard"
                    onClick={() => setIsOpen(false)}
                    className="flex min-h-[48px] w-full items-center justify-center gap-2 bg-[#007A8F] px-4 py-3 text-xs font-semibold tracking-[0.08em] text-white uppercase transition-colors hover:bg-[#1A2930] dark:bg-[#009AB4] dark:text-[#0B1317] dark:hover:bg-[#2AC2DC]"
                  >
                    <CalendarCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Book a Service</span>
                  </a>
                </div>

                {/* Direct phone & WhatsApp contacts */}
                <div className="mt-6 border-t border-[#DCE4E8] pt-5 dark:border-[#263B45]">
                  <p className="mb-3 text-[11px] font-semibold tracking-[0.12em] text-[#4A5D66] uppercase dark:text-[#B6C6CE]">
                    {SITE.callWhatsAppLabel}
                  </p>
                  <div className="space-y-3">
                    {/* Primary line */}
                    <div className="border border-[#DCE4E8] bg-[#F4F7F8] p-3 dark:border-[#263B45] dark:bg-[#16242B]">
                      <p className="text-[11px] font-semibold tracking-[0.08em] text-[#4A5D66] uppercase dark:text-[#B6C6CE]">
                        Primary Line
                      </p>
                      <p className="font-heading mt-0.5 text-lg font-bold text-[#1A2930] dark:text-[#F4F7F8]">
                        {SITE.phones.primary.display}
                      </p>
                      <div className="mt-2.5 grid grid-cols-2 gap-2">
                        <a
                          href={SITE.phones.primary.tel}
                          className="flex min-h-[44px] items-center justify-center gap-1.5 border border-[#1A2930] bg-[#1A2930] px-2 py-2 text-xs font-semibold tracking-[0.05em] text-white uppercase transition-colors hover:bg-[#007A8F] hover:border-[#007A8F] dark:border-[#263B45] dark:bg-[#0B1317]"
                        >
                          <Phone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>Call</span>
                        </a>
                        <a
                          href={primaryWaHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex min-h-[44px] items-center justify-center gap-1.5 border border-[#007A8F] bg-white px-2 py-2 text-xs font-semibold tracking-[0.05em] text-[#007A8F] uppercase transition-colors hover:bg-[#007A8F] hover:text-white dark:border-[#2AC2DC] dark:bg-[#0F191E] dark:text-[#2AC2DC] dark:hover:bg-[#009AB4] dark:hover:text-[#0B1317]"
                        >
                          <MessageSquare className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>WhatsApp</span>
                        </a>
                      </div>
                    </div>

                    {/* Secondary line */}
                    <div className="border border-[#DCE4E8] bg-[#F4F7F8] p-3 dark:border-[#263B45] dark:bg-[#16242B]">
                      <p className="text-[11px] font-semibold tracking-[0.08em] text-[#4A5D66] uppercase dark:text-[#B6C6CE]">
                        Secondary Line
                      </p>
                      <p className="font-heading mt-0.5 text-lg font-bold text-[#1A2930] dark:text-[#F4F7F8]">
                        {SITE.phones.secondary.display}
                      </p>
                      <div className="mt-2.5 grid grid-cols-2 gap-2">
                        <a
                          href={SITE.phones.secondary.tel}
                          className="flex min-h-[44px] items-center justify-center gap-1.5 border border-[#1A2930] bg-[#1A2930] px-2 py-2 text-xs font-semibold tracking-[0.05em] text-white uppercase transition-colors hover:bg-[#007A8F] hover:border-[#007A8F] dark:border-[#263B45] dark:bg-[#0B1317]"
                        >
                          <Phone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>Call</span>
                        </a>
                        <a
                          href={secondaryWaHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex min-h-[44px] items-center justify-center gap-1.5 border border-[#007A8F] bg-white px-2 py-2 text-xs font-semibold tracking-[0.05em] text-[#007A8F] uppercase transition-colors hover:bg-[#007A8F] hover:text-white dark:border-[#2AC2DC] dark:bg-[#0F191E] dark:text-[#2AC2DC] dark:hover:bg-[#009AB4] dark:hover:text-[#0B1317]"
                        >
                          <MessageSquare className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>WhatsApp</span>
                        </a>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Drawer footer */}
              <div className="border-t border-[#DCE4E8] bg-[#F4F7F8] px-4 py-3 text-center dark:border-[#263B45] dark:bg-[#132026]">
                <p className="text-[11px] font-semibold tracking-[0.08em] text-[#4A5D66] uppercase dark:text-[#B6C6CE]">
                  {SITE.primaryHeadline}
                </p>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
