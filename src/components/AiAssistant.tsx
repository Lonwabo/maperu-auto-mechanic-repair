import { useEffect, useRef, useState, type SyntheticEvent } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowRight,
  CalendarCheck,
  ExternalLink,
  Loader2,
  MessageSquare,
  Send,
  Wrench,
  X,
} from 'lucide-react';
import { SITE } from '../data/site';
import {
  QUICK_PROMPTS,
  askAssistant,
  type AssistantAction,
} from '../lib/assistantClient';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  matchedServiceNames?: string[];
  actions?: AssistantAction[];
}

const FALLBACK_QUICK_PROMPTS: readonly string[] = [
  "My car won't start",
  'Brake or suspension noise',
  'Flat tyre / roadside help',
  'How do I reach you?',
];

const WELCOME_MESSAGE: ChatMessage = {
  id: 'welcome',
  role: 'assistant',
  text: `Hi — describe what your vehicle is doing and I will point you to the right ${SITE.businessName} service in ${SITE.location.display}. You can also tap a quick prompt below.`,
};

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

export default function AiAssistant() {
  const [mounted, setMounted] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE]);
  const [isLoading, setIsLoading] = useState(false);

  const launcherRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const wasOpenRef = useRef(false);
  const messageCounterRef = useRef(1);

  const starterPrompts =
    QUICK_PROMPTS && QUICK_PROMPTS.length > 0 ? QUICK_PROMPTS.slice(0, 4) : FALLBACK_QUICK_PROMPTS;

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

  // Focus management, scroll lock, Escape, and Tab trap
  useEffect(() => {
    if (!isOpen) {
      if (wasOpenRef.current) {
        wasOpenRef.current = false;
        launcherRef.current?.focus();
      }
      return;
    }

    wasOpenRef.current = true;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const rafId = window.requestAnimationFrame(() => {
      inputRef.current?.focus();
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

  // Auto-scroll conversation to latest message
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'auto', block: 'end' });
    }
  }, [messages, isLoading, isOpen]);

  const sendMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || isLoading) return;

    const userMsgId = `u-${messageCounterRef.current++}`;
    setMessages((prev) => [...prev, { id: userMsgId, role: 'user', text: trimmed }]);
    setInputValue('');
    setIsLoading(true);

    try {
      const reply = await askAssistant(trimmed);
      const botMsgId = `a-${messageCounterRef.current++}`;
      setMessages((prev) => [
        ...prev,
        {
          id: botMsgId,
          role: 'assistant',
          text: reply.text,
          matchedServiceNames: reply.matchedServices.map((s) => s.name),
          actions: reply.actions,
        },
      ]);
    } catch {
      const fallbackId = `a-${messageCounterRef.current++}`;
      setMessages((prev) => [
        ...prev,
        {
          id: fallbackId,
          role: 'assistant',
          text: `Sorry, I could not load a response just now. Please Call or WhatsApp ${SITE.phones.primary.display} or ${SITE.phones.secondary.display} for direct assistance.`,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    void sendMessage(inputValue);
  };

  const handleActionClick = (action: AssistantAction) => {
    if (!action.external) {
      setIsOpen(false);
    }
  };

  return (
    <>
      {/* Floating launcher — cleared above MobileQuickBar on mobile */}
      <button
        ref={launcherRef}
        type="button"
        onClick={() => setIsOpen(true)}
        aria-expanded={isOpen}
        aria-controls="maperu-assistant-drawer"
        className="fixed right-3 bottom-[calc(4.1rem+env(safe-area-inset-bottom))] z-40 inline-flex min-h-[44px] items-center gap-2 border border-[#009AB4] bg-[#1A2930] px-3 py-2 text-xs font-semibold tracking-[0.06em] text-white uppercase transition-colors hover:bg-[#007A8F] md:right-5 md:bottom-5 md:px-4 md:py-2.5 md:text-xs"
      >
        <Wrench className="h-4 w-4 shrink-0 text-[#009AB4]" aria-hidden="true" />
        <span className="font-heading tracking-[0.06em]">Ask MAPERU</span>
      </button>

      {mounted &&
        isOpen &&
        createPortal(
          <div className="fixed inset-0 z-50" role="presentation">
            {/* Backdrop */}
            <div
              className="fixed inset-0 bg-[#1A2930]/60 transition-opacity"
              onClick={() => setIsOpen(false)}
              aria-hidden="true"
            />

            {/* Drawer / Mobile bottom sheet */}
            <div
              ref={panelRef}
              id="maperu-assistant-drawer"
              role="dialog"
              aria-modal="true"
              aria-labelledby="maperu-assistant-title"
              className="fixed inset-x-0 bottom-0 flex h-[85dvh] max-h-[680px] flex-col border-t-[3px] border-[#009AB4] bg-white text-[#1A2930] sm:inset-x-auto sm:inset-y-0 sm:right-0 sm:h-full sm:max-h-none sm:w-[min(100vw,420px)] sm:border-t-0 sm:border-l-[3px] dark:bg-[#0F191E] dark:text-[#F4F7F8]"
            >
              {/* Header */}
              <div className="flex items-center justify-between gap-3 border-b-[3px] border-[#009AB4] bg-[#1A2930] px-4 py-3 text-white dark:bg-[#0B1317]">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center border border-[#009AB4] bg-[#1A2930] text-[#009AB4]">
                    <MessageSquare className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p
                      id="maperu-assistant-title"
                      className="font-heading truncate text-sm font-bold tracking-[0.06em] uppercase"
                    >
                      Ask MAPERU
                    </p>
                    <p className="truncate text-[11px] font-medium text-[#DCE4E8]">
                      Auto Service Assistant — {SITE.location.display}
                    </p>
                  </div>
                </div>
                <button
                  ref={closeButtonRef}
                  type="button"
                  onClick={() => setIsOpen(false)}
                  aria-label="Close assistant"
                  className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center border border-[#4A5D66] text-white transition-colors hover:border-[#009AB4] hover:bg-[#007A8F]"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              {/* Messages */}
              <div
                className="flex-1 space-y-4 overflow-y-auto bg-white p-4 dark:bg-[#0F191E]"
                role="log"
                aria-live="polite"
                aria-label="Assistant conversation"
              >
                {messages.map((msg, idx) => (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[92%] px-3.5 py-2.5 text-sm leading-relaxed ${
                        msg.role === 'user'
                          ? 'bg-[#1A2930] text-white dark:bg-[#009AB4] dark:text-[#0B1317]'
                          : 'border border-[#DCE4E8] border-l-[3px] border-l-[#009AB4] bg-[#F4F7F8] text-[#1A2930] dark:border-[#263B45] dark:bg-[#16242B] dark:text-[#F4F7F8]'
                      }`}
                    >
                      <p className="whitespace-pre-line">{msg.text}</p>

                      {msg.matchedServiceNames && msg.matchedServiceNames.length > 0 && (
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {msg.matchedServiceNames.map((name) => (
                            <span
                              key={name}
                              className="inline-block border border-[#DCE4E8] bg-white px-2 py-0.5 text-[11px] font-semibold text-[#007A8F] dark:border-[#263B45] dark:bg-[#0F191E] dark:text-[#2AC2DC]"
                            >
                              {name}
                            </span>
                          ))}
                        </div>
                      )}

                      {msg.actions && msg.actions.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-2">
                          {msg.actions.map((action) => {
                            const isPrimary = action.kind === 'book';
                            return (
                              <a
                                key={`${msg.id}-${action.label}`}
                                href={action.href}
                                target={action.external ? '_blank' : undefined}
                                rel={action.external ? 'noopener noreferrer' : undefined}
                                onClick={() => handleActionClick(action)}
                                className={`inline-flex min-h-[40px] items-center gap-1.5 px-3 py-2 text-[11px] font-semibold tracking-[0.06em] uppercase transition-colors ${
                                  isPrimary
                                    ? 'bg-[#007A8F] text-white hover:bg-[#1A2930] dark:bg-[#009AB4] dark:text-[#0B1317] dark:hover:bg-[#2AC2DC]'
                                    : 'border border-[#1A2930] bg-white text-[#1A2930] hover:bg-[#1A2930] hover:text-white dark:border-[#2AC2DC] dark:bg-[#0F191E] dark:text-[#F4F7F8] dark:hover:bg-[#009AB4] dark:hover:text-[#0B1317]'
                                }`}
                              >
                                {action.kind === 'book' && (
                                  <CalendarCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                )}
                                {action.kind === 'whatsapp' && (
                                  <MessageSquare className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                )}
                                {action.kind === 'link' && (
                                  <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                )}
                                <span>{action.label}</span>
                                {action.external && (
                                  <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                                )}
                              </a>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Starter chips immediately after welcome message */}
                    {idx === 0 && msg.id === 'welcome' && (
                      <div className="mt-3 flex w-full flex-wrap gap-2" aria-label="Quick prompts">
                        {starterPrompts.map((prompt) => (
                          <button
                            key={prompt}
                            type="button"
                            disabled={isLoading}
                            onClick={() => void sendMessage(prompt)}
                            className="min-h-[40px] border border-[#DCE4E8] bg-white px-3 py-2 text-left text-xs font-medium text-[#1A2930] transition-colors hover:border-[#009AB4] hover:bg-[#F4F7F8] hover:text-[#007A8F] disabled:opacity-60 dark:border-[#263B45] dark:bg-[#16242B] dark:text-[#F4F7F8] dark:hover:border-[#009AB4] dark:hover:text-[#2AC2DC]"
                          >
                            {prompt}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ))}

                {isLoading && (
                  <div className="flex items-start">
                    <div className="inline-flex items-center gap-2 border border-[#DCE4E8] border-l-[3px] border-l-[#009AB4] bg-[#F4F7F8] px-3.5 py-2.5 text-xs font-medium text-[#4A5D66] dark:border-[#263B45] dark:bg-[#16242B] dark:text-[#B6C6CE]">
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-[#007A8F] dark:text-[#2AC2DC]" aria-hidden="true" />
                      <span>Matching your question to our services...</span>
                    </div>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>

              {/* Composer */}
              <div className="safe-bottom border-t border-[#DCE4E8] bg-[#F4F7F8] p-3 dark:border-[#263B45] dark:bg-[#132026]">
                <p className="mb-2 text-[10px] leading-snug text-[#4A5D66] dark:text-[#B6C6CE]">
                  Service matcher only — for confirmed quotes or call-outs, call or WhatsApp{' '}
                  <a
                    href={SITE.phones.primary.tel}
                    className="font-semibold text-[#007A8F] hover:underline dark:text-[#2AC2DC]"
                  >
                    {SITE.phones.primary.display}
                  </a>
                  .
                </p>
                <form onSubmit={handleSubmit} className="flex items-center gap-2">
                  <label htmlFor="maperu-assistant-input" className="sr-only">
                    Describe your vehicle issue
                  </label>
                  <input
                    ref={inputRef}
                    id="maperu-assistant-input"
                    type="text"
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.nativeEvent.isComposing && e.key === 'Enter') {
                        e.preventDefault();
                      }
                    }}
                    placeholder="e.g. Car won't start, brakes grinding..."
                    className="min-h-[44px] min-w-0 flex-1 border border-[#DCE4E8] bg-white px-3 py-2 text-sm text-[#1A2930] placeholder:text-[#4A5D66]/70 focus:border-[#009AB4] focus:outline-none dark:border-[#263B45] dark:bg-[#0F191E] dark:text-[#F4F7F8] dark:placeholder:text-[#8DA2AC]"
                  />
                  <button
                    type="submit"
                    aria-label="Send message"
                    disabled={isLoading || !inputValue.trim()}
                    className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center bg-[#007A8F] px-3 text-white transition-colors hover:bg-[#1A2930] disabled:bg-[#DCE4E8] disabled:text-[#4A5D66] dark:bg-[#009AB4] dark:text-[#0B1317] dark:hover:bg-[#2AC2DC] dark:disabled:bg-[#263B45] dark:disabled:text-[#8DA2AC]"
                  >
                    <Send className="h-4 w-4" aria-hidden="true" />
                  </button>
                </form>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
