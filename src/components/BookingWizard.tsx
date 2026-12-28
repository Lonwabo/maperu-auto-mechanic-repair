import { useCallback, useEffect, useId, useMemo, useRef, useState, type ComponentType, type MouseEvent } from 'react';
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BatteryWarning,
  Check,
  CircleDot,
  Copy,
  Disc3,
  Gauge,
  MessageSquare,
  ShieldAlert,
  Wrench,
  Zap,
} from 'lucide-react';
import { SERVICES, SITE, type ServiceIconName } from '../data/site';
import {
  buildWhatsAppBookingUrl,
  createEmptyBookingData,
  formatBookingSummary,
  type AssistanceType,
  type BookingFormData,
  type UrgencyLevel,
} from '../lib/booking';

export interface BookingWizardProps {
  heading?: string;
  compact?: boolean;
}

type WizardStep = 1 | 2 | 3 | 4;

type FieldErrors = Partial<
  Record<
    | 'services'
    | 'assistanceType'
    | 'vehicleMake'
    | 'vehicleModel'
    | 'issueDescription'
    | 'locationArea'
    | 'customerName'
    | 'customerPhone',
    string
  >
>;

const STEP_LABELS: { step: WizardStep; title: string; short: string }[] = [
  { step: 1, title: 'Service Needed', short: 'Service' },
  { step: 2, title: 'Vehicle & Mode', short: 'Vehicle' },
  { step: 3, title: 'Location & Timing', short: 'Location' },
  { step: 4, title: 'Contact & Review', short: 'Review' },
];

const SERVICE_ICONS: Record<ServiceIconName, ComponentType<{ className?: string; 'aria-hidden'?: boolean }>> = {
  Gauge,
  Disc3,
  Activity,
  Zap,
  BatteryWarning,
  Wrench,
  CircleDot,
  ShieldAlert,
};

const ASSISTANCE_OPTIONS: {
  value: AssistanceType;
  label: string;
  description: string;
  icon: ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
}[] = [
  {
    value: 'Mobile Call-Out',
    label: 'Mobile Call-Out',
    description: 'We come to your home, workplace, or parked vehicle.',
    icon: Wrench,
  },
  {
    value: 'Roadside Breakdown',
    label: 'Roadside Breakdown',
    description: 'Emergency roadside outcall for a stopped or stranded vehicle.',
    icon: ShieldAlert,
  },
];

const URGENCY_OPTIONS: { value: UrgencyLevel; label: string }[] = [
  { value: 'Normal', label: 'Normal' },
  { value: 'Soon (Next 1–2 Days)', label: 'Soon (Next 1–2 Days)' },
  { value: 'Urgent / Stranded Now', label: 'Urgent / Stranded Now' },
];

const TIME_WINDOWS = [
  'Urgent / As soon as possible',
  'Morning',
  'Midday',
  'Afternoon',
] as const;

function parseServicesFromUrl(): string[] {
  if (typeof window === 'undefined') return [];
  const params = new URLSearchParams(window.location.search);
  const raw = params.get('service');
  if (!raw) return [];

  const tokens = raw
    .split(',')
    .map((part) => part.trim().toLowerCase())
    .filter(Boolean);

  if (tokens.length === 0) return [];

  const matched: string[] = [];
  for (const token of tokens) {
    const found = SERVICES.find(
      (s) => s.name.toLowerCase() === token || s.slug.toLowerCase() === token || s.id.toLowerCase() === token,
    );
    if (found && !matched.includes(found.name)) {
      matched.push(found.name);
    }
  }
  return matched;
}

function combinePreferredDateTime(date: string, windowLabel: string): string {
  const cleanDate = date.trim();
  const cleanWindow = windowLabel.trim();
  if (cleanDate && cleanWindow) return `${cleanDate} · ${cleanWindow}`;
  return cleanDate || cleanWindow;
}

function InlineError({ message, id }: { message?: string; id?: string }) {
  if (!message) return null;
  const colonIdx = message.indexOf(':');
  const prefix = colonIdx > 0 ? message.slice(0, colonIdx + 1) : '';
  const body = colonIdx > 0 ? message.slice(colonIdx + 1).trim() : message;

  return (
    <p
      id={id}
      role="alert"
      className="mt-2 flex items-start gap-2 border-l-[3px] border-[#009AB4] bg-[#F4F7F8] px-3 py-2 text-xs font-medium text-[#1A2930] dark:bg-[#132026] dark:text-[#F4F7F8]"
    >
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#007A8F] dark:text-[#2AC2DC]" aria-hidden={true} />
      <span>
        {prefix && <strong className="font-semibold text-[#1A2930] dark:text-[#2AC2DC]">{prefix} </strong>}
        {body}
      </span>
    </p>
  );
}

export default function BookingWizard({
  heading = 'Book a Service / Request Assistance',
  compact = false,
}: BookingWizardProps) {
  const idPrefix = useId();
  const [step, setStep] = useState<WizardStep>(1);
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [formData, setFormData] = useState<BookingFormData>(() => createEmptyBookingData());
  const [preferredDate, setPreferredDate] = useState('');
  const [timeWindow, setTimeWindow] = useState<string>('Morning');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [copied, setCopied] = useState(false);
  const [copyAnnouncement, setCopyAnnouncement] = useState('');
  const [maxVisitedStep, setMaxVisitedStep] = useState<WizardStep>(1);

  const stepHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const makeRef = useRef<HTMLInputElement | null>(null);
  const modelRef = useRef<HTMLInputElement | null>(null);
  const issueRef = useRef<HTMLTextAreaElement | null>(null);
  const locationRef = useRef<HTMLInputElement | null>(null);
  const nameRef = useRef<HTMLInputElement | null>(null);
  const phoneRef = useRef<HTMLInputElement | null>(null);
  const hasInteractedWithServiceRef = useRef(false);
  const copyTimerRef = useRef<number | null>(null);

  const applyUrlServiceParam = useCallback(() => {
    const matched = parseServicesFromUrl();
    if (matched.length > 0 && !hasInteractedWithServiceRef.current) {
      setSelectedServices(matched);
      setFormData((prev) => ({
        ...prev,
        service: matched.join(', '),
      }));
    }
  }, []);

  // Pre-select ?service= on mount and across Astro ClientRouter page loads
  useEffect(() => {
    applyUrlServiceParam();
    const handlePageLoad = () => {
      hasInteractedWithServiceRef.current = false;
      applyUrlServiceParam();
    };
    document.addEventListener('astro:page-load', handlePageLoad);
    return () => {
      document.removeEventListener('astro:page-load', handlePageLoad);
    };
  }, [applyUrlServiceParam]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  // Keep formData synchronized with selectedServices and preferredDateTime
  const effectiveData = useMemo<BookingFormData>(() => {
    return {
      ...formData,
      service: selectedServices.join(', '),
      preferredDateTime: combinePreferredDateTime(preferredDate, timeWindow),
    };
  }, [formData, selectedServices, preferredDate, timeWindow]);

  const toggleService = (serviceName: string) => {
    hasInteractedWithServiceRef.current = true;
    setSelectedServices((prev) => {
      const exists = prev.includes(serviceName);
      const next = exists ? prev.filter((name) => name !== serviceName) : [...prev, serviceName];
      if (next.length > 0 && errors.services) {
        setErrors((e) => ({ ...e, services: undefined }));
      }
      return next;
    });
  };

  const updateField = <K extends keyof BookingFormData>(field: K, value: BookingFormData[K]) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (field in errors) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const focusStepHeading = () => {
    window.requestAnimationFrame(() => {
      stepHeadingRef.current?.focus();
    });
  };

  const goToStep = (target: WizardStep) => {
    setStep(target);
    setMaxVisitedStep((prev) => (target > prev ? target : prev));
    focusStepHeading();
  };

  const validateStep = (targetStep: WizardStep): boolean => {
    const nextErrors: FieldErrors = {};

    if (targetStep === 1) {
      if (selectedServices.length === 0) {
        nextErrors.services = 'Required: Please select at least one service to continue.';
      }
    }

    if (targetStep === 2) {
      if (!formData.assistanceType) {
        nextErrors.assistanceType = 'Required: Please choose Mobile Call-Out or Roadside Breakdown.';
      }
      if (!formData.vehicleMake.trim()) {
        nextErrors.vehicleMake = 'Required: Please enter your vehicle make (e.g. Toyota, VW, Ford).';
      }
      if (!formData.vehicleModel.trim()) {
        nextErrors.vehicleModel = 'Required: Please enter your vehicle model (e.g. Corolla, Polo, Ranger).';
      }
      if (!formData.issueDescription.trim()) {
        nextErrors.issueDescription = 'Required: Please add a short description of the issue or warning signs.';
      }
    }

    if (targetStep === 3) {
      const needsLocation = true;
      if (needsLocation && !formData.locationArea.trim()) {
        nextErrors.locationArea =
          'Required: Please enter your area or landmark in Butterworth, Eastern Cape so we know where to assist.';
      }
    }

    if (targetStep === 4) {
      if (!formData.customerName.trim()) {
        nextErrors.customerName = 'Required: Please enter your name.';
      }
      const rawPhone = formData.customerPhone.trim();
      const digits = rawPhone.replace(/\D/g, '');
      if (!rawPhone) {
        nextErrors.customerPhone = 'Required: Please enter your phone or WhatsApp number.';
      } else if (digits.length < 7 || digits.length > 15) {
        nextErrors.customerPhone =
          'Check: Please enter a valid phone or WhatsApp number (for example 065 981 4474 or +27 65 981 4474).';
      }
    }

    setErrors((prev) => ({
      ...prev,
      ...(targetStep === 1 ? { services: nextErrors.services } : {}),
      ...(targetStep === 2
        ? {
            assistanceType: nextErrors.assistanceType,
            vehicleMake: nextErrors.vehicleMake,
            vehicleModel: nextErrors.vehicleModel,
            issueDescription: nextErrors.issueDescription,
          }
        : {}),
      ...(targetStep === 3 ? { locationArea: nextErrors.locationArea } : {}),
      ...(targetStep === 4
        ? {
            customerName: nextErrors.customerName,
            customerPhone: nextErrors.customerPhone,
          }
        : {}),
    }));

    if (Object.keys(nextErrors).length > 0) {
      if (nextErrors.vehicleMake) makeRef.current?.focus();
      else if (nextErrors.vehicleModel) modelRef.current?.focus();
      else if (nextErrors.issueDescription) issueRef.current?.focus();
      else if (nextErrors.locationArea) locationRef.current?.focus();
      else if (nextErrors.customerName) nameRef.current?.focus();
      else if (nextErrors.customerPhone) phoneRef.current?.focus();
      return false;
    }

    return true;
  };

  const handleNext = () => {
    if (!validateStep(step)) return;
    if (step < 4) {
      goToStep((step + 1) as WizardStep);
    }
  };

  const handleBack = () => {
    if (step > 1) {
      goToStep((step - 1) as WizardStep);
    }
  };

  const handleWhatsAppClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (!validateStep(4)) {
      event.preventDefault();
    }
  };

  const handleCopySummary = async () => {
    const summary = formatBookingSummary(effectiveData);
    let success = false;

    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(summary);
        success = true;
      } catch {
        success = false;
      }
    }

    if (!success) {
      try {
        const textarea = document.createElement('textarea');
        textarea.value = summary;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        textarea.style.left = '-9999px';
        document.body.appendChild(textarea);
        textarea.select();
        success = document.execCommand('copy');
        document.body.removeChild(textarea);
      } catch {
        success = false;
      }
    }

    if (success) {
      setCopied(true);
      setCopyAnnouncement('Booking summary copied to clipboard.');
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopied(false);
        setCopyAnnouncement('');
      }, 3200);
    } else {
      setCopyAnnouncement('Check: Unable to copy automatically. Please select and copy from the summary.');
    }
  };

  const primaryWaUrl = buildWhatsAppBookingUrl(SITE.phones.primary.e164, effectiveData);
  const secondaryWaUrl = buildWhatsAppBookingUrl(SITE.phones.secondary.e164, effectiveData);

  const vehicleSummary = [
    formData.vehicleYear.trim(),
    formData.vehicleMake.trim(),
    formData.vehicleModel.trim(),
  ]
    .filter(Boolean)
    .join(' ');

  const locationRequired = true;
  const progressPercent = ((step - 1) / 3) * 100;

  return (
    <div className="border border-[#DCE4E8] border-t-[4px] border-t-[#009AB4] bg-white transition-colors dark:border-[#263B45] dark:bg-[#16242B]">
      <style>{`
        @keyframes maperuWizardStepIn {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .maperu-wizard-step {
          animation: maperuWizardStepIn 200ms cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        @media (prefers-reduced-motion: reduce) {
          .maperu-wizard-step { animation: none; }
        }
      `}</style>

      {/* Wizard header */}
      <div className={`border-b border-[#DCE4E8] bg-[#F4F7F8] dark:border-[#263B45] dark:bg-[#132026] ${compact ? 'px-5 py-4 sm:px-6' : 'px-5 py-5 sm:px-8'}`}>
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="font-heading text-xl font-bold tracking-[0.03em] text-[#1A2930] uppercase sm:text-2xl dark:text-[#F4F7F8]">
            {heading}
          </h2>
          <p className="text-xs font-semibold tracking-[0.08em] text-[#007A8F] uppercase dark:text-[#2AC2DC]">
            Step {step} of 4
          </p>
        </div>

        {/* Progress track */}
        <div className="mt-4">
          <div className="h-1 w-full bg-[#DCE4E8] dark:bg-[#263B45]" aria-hidden="true">
            <div
              className="h-full bg-[#009AB4] transition-all duration-200 ease-out"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <ol className="mt-3 grid grid-cols-4 gap-2" aria-label="Booking progress">
            {STEP_LABELS.map((item) => {
              const isActive = step === item.step;
              const isCompleted = step > item.step;
              const canJump = item.step <= maxVisitedStep && item.step !== step;
              return (
                <li key={item.step}>
                  <button
                    type="button"
                    disabled={!canJump}
                    onClick={() => {
                      if (item.step < step || (item.step <= maxVisitedStep && validateStep(step))) {
                        goToStep(item.step);
                      }
                    }}
                    aria-current={isActive ? 'step' : undefined}
                    className={`flex min-h-[44px] w-full items-center gap-2 text-left transition-colors ${
                      canJump ? 'cursor-pointer hover:text-[#007A8F]' : 'cursor-default'
                    }`}
                  >
                    <span
                      className={`inline-flex h-6 w-6 shrink-0 items-center justify-center border text-[11px] font-bold ${
                        isActive
                          ? 'border-[#009AB4] bg-[#1A2930] text-white dark:bg-[#009AB4] dark:text-[#0B1317]'
                          : isCompleted
                            ? 'border-[#007A8F] bg-[#007A8F] text-white dark:border-[#2AC2DC] dark:bg-[#007A8F]'
                            : 'border-[#DCE4E8] bg-white text-[#4A5D66] dark:border-[#263B45] dark:bg-[#0F191E] dark:text-[#B6C6CE]'
                      }`}
                    >
                      {isCompleted ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : item.step}
                    </span>
                    <span
                      className={`hidden text-[11px] font-semibold tracking-[0.06em] uppercase sm:inline ${
                        isActive ? 'text-[#1A2930] dark:text-[#F4F7F8]' : isCompleted ? 'text-[#007A8F] dark:text-[#2AC2DC]' : 'text-[#4A5D66] dark:text-[#B6C6CE]'
                      }`}
                    >
                      {item.short}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      </div>

      {/* Step body */}
      <div className={compact ? 'p-5 sm:p-6' : 'p-5 sm:p-8'}>
        {/* Step 1: Service Needed */}
        {step === 1 && (
          <div key="step-1" className="maperu-wizard-step">
            <h3
              ref={stepHeadingRef}
              tabIndex={-1}
              className="font-heading text-lg font-bold tracking-[0.03em] text-[#1A2930] uppercase focus:outline-none dark:text-[#F4F7F8]"
            >
              1. Service Needed
            </h3>
            <p className="mt-1 text-sm text-[#4A5D66] dark:text-[#B6C6CE]">
              Select one or more services that match what your vehicle needs.
            </p>

            <div
              className={`mt-5 grid grid-cols-1 gap-3 ${compact ? 'sm:grid-cols-2' : 'sm:grid-cols-2 lg:grid-cols-2'}`}
              role="group"
              aria-label="Available services"
            >
              {SERVICES.map((service) => {
                const Icon = SERVICE_ICONS[service.iconName];
                const selected = selectedServices.includes(service.name);
                return (
                  <button
                    key={service.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleService(service.name)}
                    className={`group flex min-h-[56px] items-start gap-3 border p-3.5 text-left transition-colors ${
                      selected
                        ? 'border-[#009AB4] border-l-4 bg-[#F4F7F8] text-[#1A2930] dark:bg-[#132026] dark:text-[#F4F7F8]'
                        : 'border-[#DCE4E8] bg-white text-[#1A2930] hover:border-[#009AB4] dark:border-[#263B45] dark:bg-[#0F191E] dark:text-[#F4F7F8]'
                    }`}
                  >
                    <span
                      className={`mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center border transition-colors ${
                        selected
                          ? 'border-[#009AB4] bg-[#007A8F] text-white dark:bg-[#009AB4] dark:text-[#0B1317]'
                          : 'border-[#DCE4E8] bg-[#F4F7F8] text-[#007A8F] group-hover:border-[#009AB4] dark:border-[#263B45] dark:bg-[#16242B] dark:text-[#2AC2DC]'
                      }`}
                    >
                      <Icon className="h-4 w-4" aria-hidden={true} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-body text-sm font-semibold text-[#1A2930] dark:text-[#F4F7F8]">
                        {service.name}
                      </span>
                      {!compact && (
                        <span className="mt-0.5 block text-xs leading-relaxed text-[#4A5D66] dark:text-[#B6C6CE]">
                          {service.shortSummary}
                        </span>
                      )}
                    </span>
                    <span
                      className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center border ${
                        selected
                          ? 'border-[#007A8F] bg-[#007A8F] text-white dark:border-[#009AB4] dark:bg-[#009AB4] dark:text-[#0B1317]'
                          : 'border-[#DCE4E8] bg-white text-transparent dark:border-[#263B45] dark:bg-[#16242B]'
                      }`}
                      aria-hidden="true"
                    >
                      <Check className="h-3.5 w-3.5" />
                    </span>
                  </button>
                );
              })}
            </div>

            <InlineError message={errors.services} id={`${idPrefix}-err-services`} />

            {selectedServices.length > 0 && (
              <p className="mt-4 text-xs font-medium text-[#4A5D66] dark:text-[#B6C6CE]">
                Selected ({selectedServices.length}):{' '}
                <span className="font-semibold text-[#1A2930] dark:text-[#F4F7F8]">{selectedServices.join(', ')}</span>
              </p>
            )}
          </div>
        )}

        {/* Step 2: Vehicle & Service Mode */}
        {step === 2 && (
          <div key="step-2" className="maperu-wizard-step space-y-5">
            <div>
              <h3
                ref={stepHeadingRef}
                tabIndex={-1}
                className="font-heading text-lg font-bold tracking-[0.03em] text-[#1A2930] uppercase focus:outline-none dark:text-[#F4F7F8]"
              >
                2. Vehicle &amp; Service Mode
              </h3>
              <p className="mt-1 text-sm text-[#4A5D66] dark:text-[#B6C6CE]">
                Tell us how you need assistance and which vehicle we are looking at.
              </p>
            </div>

            {/* Service mode selector */}
            <div>
              <p className="mb-2 text-xs font-semibold tracking-[0.08em] text-[#1A2930] uppercase dark:text-[#F4F7F8]">
                How can we help? <span className="text-[#007A8F] dark:text-[#2AC2DC]">(Required)</span>
              </p>
              <div
                className="grid grid-cols-1 gap-2.5 sm:grid-cols-2"
                role="radiogroup"
                aria-label="Service mode"
              >
                {ASSISTANCE_OPTIONS.map((option) => {
                  const Icon = option.icon;
                  const active = formData.assistanceType === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => updateField('assistanceType', option.value)}
                      className={`flex min-h-[56px] flex-col items-start gap-1.5 border p-3.5 text-left transition-colors ${
                        active
                          ? 'border-[#009AB4] border-t-[3px] bg-[#F4F7F8] text-[#1A2930] dark:bg-[#132026] dark:text-[#F4F7F8]'
                          : 'border-[#DCE4E8] bg-white text-[#1A2930] hover:border-[#009AB4] dark:border-[#263B45] dark:bg-[#0F191E] dark:text-[#F4F7F8]'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <Icon
                          className={`h-4 w-4 shrink-0 ${active ? 'text-[#007A8F] dark:text-[#2AC2DC]' : 'text-[#4A5D66] dark:text-[#B6C6CE]'}`}
                          aria-hidden={true}
                        />
                        <span
                          className={`inline-flex h-4 w-4 shrink-0 items-center justify-center border ${
                            active
                              ? 'border-[#007A8F] bg-[#007A8F] text-white dark:border-[#009AB4] dark:bg-[#009AB4] dark:text-[#0B1317]'
                              : 'border-[#DCE4E8] bg-white dark:border-[#263B45] dark:bg-[#16242B]'
                          }`}
                          aria-hidden="true"
                        >
                          {active && <Check className="h-3 w-3" />}
                        </span>
                      </div>
                      <span className="text-xs font-semibold text-[#1A2930] dark:text-[#F4F7F8]">{option.label}</span>
                      <span className="text-[11px] leading-snug text-[#4A5D66] dark:text-[#B6C6CE]">
                        {option.description}
                      </span>
                    </button>
                  );
                })}
              </div>
              <InlineError message={errors.assistanceType} id={`${idPrefix}-err-mode`} />
            </div>

            {/* Vehicle inputs */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-6">
              <div className="sm:col-span-3">
                <label
                  htmlFor={`${idPrefix}-make`}
                  className="mb-1.5 block text-xs font-semibold tracking-[0.06em] text-[#1A2930] uppercase dark:text-[#F4F7F8]"
                >
                  Vehicle Make <span className="text-[#007A8F]">*</span>
                </label>
                <input
                  ref={makeRef}
                  id={`${idPrefix}-make`}
                  type="text"
                  autoComplete="off"
                  value={formData.vehicleMake}
                  onChange={(e) => updateField('vehicleMake', e.target.value)}
                  placeholder="e.g. Toyota, VW, Ford"
                  aria-invalid={Boolean(errors.vehicleMake)}
                  aria-describedby={errors.vehicleMake ? `${idPrefix}-err-make` : undefined}
                  className="min-h-[44px] w-full border border-[#DCE4E8] bg-white px-3.5 py-2.5 text-sm text-[#1A2930] placeholder:text-[#4A5D66]/70 focus:border-[#009AB4] focus:outline-none dark:border-[#263B45] dark:bg-[#0F191E] dark:text-[#F4F7F8] dark:placeholder:text-[#8DA2AC]"
                />
                <InlineError message={errors.vehicleMake} id={`${idPrefix}-err-make`} />
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor={`${idPrefix}-model`}
                  className="mb-1.5 block text-xs font-semibold tracking-[0.06em] text-[#1A2930] uppercase dark:text-[#F4F7F8]"
                >
                  Vehicle Model <span className="text-[#007A8F]">*</span>
                </label>
                <input
                  ref={modelRef}
                  id={`${idPrefix}-model`}
                  type="text"
                  autoComplete="off"
                  value={formData.vehicleModel}
                  onChange={(e) => updateField('vehicleModel', e.target.value)}
                  placeholder="e.g. Corolla, Polo"
                  aria-invalid={Boolean(errors.vehicleModel)}
                  aria-describedby={errors.vehicleModel ? `${idPrefix}-err-model` : undefined}
                  className="min-h-[44px] w-full border border-[#DCE4E8] bg-white px-3.5 py-2.5 text-sm text-[#1A2930] placeholder:text-[#4A5D66]/70 focus:border-[#009AB4] focus:outline-none dark:border-[#263B45] dark:bg-[#0F191E] dark:text-[#F4F7F8] dark:placeholder:text-[#8DA2AC]"
                />
                <InlineError message={errors.vehicleModel} id={`${idPrefix}-err-model`} />
              </div>

              <div className="sm:col-span-1">
                <label
                  htmlFor={`${idPrefix}-year`}
                  className="mb-1.5 block text-xs font-semibold tracking-[0.06em] text-[#1A2930] uppercase dark:text-[#F4F7F8]"
                >
                  Year
                </label>
                <input
                  id={`${idPrefix}-year`}
                  type="text"
                  inputMode="numeric"
                  maxLength={4}
                  value={formData.vehicleYear}
                  onChange={(e) => updateField('vehicleYear', e.target.value.replace(/[^\d]/g, ''))}
                  placeholder="2018"
                  className="min-h-[44px] w-full border border-[#DCE4E8] bg-white px-3 py-2.5 text-sm text-[#1A2930] placeholder:text-[#4A5D66]/70 focus:border-[#009AB4] focus:outline-none dark:border-[#263B45] dark:bg-[#0F191E] dark:text-[#F4F7F8] dark:placeholder:text-[#8DA2AC]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor={`${idPrefix}-issue`}
                className="mb-1.5 block text-xs font-semibold tracking-[0.06em] text-[#1A2930] uppercase dark:text-[#F4F7F8]"
              >
                Short description of issue / warning signs <span className="text-[#007A8F]">*</span>
              </label>
              <textarea
                ref={issueRef}
                id={`${idPrefix}-issue`}
                rows={3}
                value={formData.issueDescription}
                onChange={(e) => updateField('issueDescription', e.target.value)}
                placeholder="Describe any noises, dashboard warning lights, leaks, or starting trouble..."
                aria-invalid={Boolean(errors.issueDescription)}
                aria-describedby={errors.issueDescription ? `${idPrefix}-err-issue` : undefined}
                className="w-full border border-[#DCE4E8] bg-white px-3.5 py-2.5 text-sm text-[#1A2930] placeholder:text-[#4A5D66]/70 focus:border-[#009AB4] focus:outline-none dark:border-[#263B45] dark:bg-[#0F191E] dark:text-[#F4F7F8] dark:placeholder:text-[#8DA2AC]"
              />
              <InlineError message={errors.issueDescription} id={`${idPrefix}-err-issue`} />
            </div>
          </div>
        )}

        {/* Step 3: Location & Timing */}
        {step === 3 && (
          <div key="step-3" className="maperu-wizard-step space-y-5">
            <div>
              <h3
                ref={stepHeadingRef}
                tabIndex={-1}
                className="font-heading text-lg font-bold tracking-[0.03em] text-[#1A2930] uppercase focus:outline-none dark:text-[#F4F7F8]"
              >
                3. Location &amp; Timing
              </h3>
              <p className="mt-1 text-sm text-[#4A5D66] dark:text-[#B6C6CE]">
                Share where the vehicle is located and when you would like assistance.
              </p>
            </div>

            {/* Safety reminder box */}
            <div className="flex items-start gap-3 border border-[#DCE4E8] border-l-4 border-l-[#009AB4] bg-[#F4F7F8] p-3.5 dark:border-[#263B45] dark:bg-[#132026]">
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#007A8F] dark:text-[#2AC2DC]" aria-hidden="true" />
              <p className="text-xs leading-relaxed font-medium text-[#1A2930] dark:text-[#F4F7F8]">
                If stranded on a road, please move well clear of traffic and switch on hazard lights.
              </p>
            </div>

            <div>
              <label
                htmlFor={`${idPrefix}-location`}
                className="mb-1.5 block text-xs font-semibold tracking-[0.06em] text-[#1A2930] uppercase dark:text-[#F4F7F8]"
              >
                Area / Landmark in {SITE.location.display}{' '}
                {locationRequired ? (
                  <span className="text-[#007A8F]">*</span>
                ) : (
                  <span className="text-[#4A5D66]">(Optional)</span>
                )}
              </label>
              <input
                ref={locationRef}
                id={`${idPrefix}-location`}
                type="text"
                value={formData.locationArea}
                onChange={(e) => updateField('locationArea', e.target.value)}
                placeholder="e.g. Near Butterworth CBD, Ext 6, or N2 turn-off"
                aria-invalid={Boolean(errors.locationArea)}
                aria-describedby={errors.locationArea ? `${idPrefix}-err-location` : undefined}
                className="min-h-[44px] w-full border border-[#DCE4E8] bg-white px-3.5 py-2.5 text-sm text-[#1A2930] placeholder:text-[#4A5D66]/70 focus:border-[#009AB4] focus:outline-none dark:border-[#263B45] dark:bg-[#0F191E] dark:text-[#F4F7F8] dark:placeholder:text-[#8DA2AC]"
              />
              <InlineError message={errors.locationArea} id={`${idPrefix}-err-location`} />
            </div>

            {/* Urgency selector */}
            <div>
              <p className="mb-2 text-xs font-semibold tracking-[0.06em] text-[#1A2930] uppercase">
                Urgency
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Urgency level">
                {URGENCY_OPTIONS.map((option) => {
                  const active = (formData.urgency || 'Normal') === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => updateField('urgency', option.value)}
                      className={`min-h-[44px] border px-3 py-2.5 text-xs font-semibold transition-colors ${
                        active
                          ? 'border-[#009AB4] bg-[#1A2930] text-white dark:bg-[#009AB4] dark:text-[#0B1317]'
                          : 'border-[#DCE4E8] bg-white text-[#1A2930] hover:border-[#009AB4] dark:border-[#263B45] dark:bg-[#0F191E] dark:text-[#F4F7F8]'
                      }`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor={`${idPrefix}-date`}
                  className="mb-1.5 block text-xs font-semibold tracking-[0.06em] text-[#1A2930] uppercase dark:text-[#F4F7F8]"
                >
                  Preferred Date <span className="text-[#4A5D66]">(Optional)</span>
                </label>
                <input
                  id={`${idPrefix}-date`}
                  type="date"
                  value={preferredDate}
                  onChange={(e) => setPreferredDate(e.target.value)}
                  className="min-h-[44px] w-full border border-[#DCE4E8] bg-white px-3.5 py-2.5 text-sm text-[#1A2930] focus:border-[#009AB4] focus:outline-none dark:border-[#263B45] dark:bg-[#0F191E] dark:text-[#F4F7F8]"
                />
              </div>

              <div>
                <label
                  htmlFor={`${idPrefix}-window`}
                  className="mb-1.5 block text-xs font-semibold tracking-[0.06em] text-[#1A2930] uppercase dark:text-[#F4F7F8]"
                >
                  Preferred Time Window
                </label>
                <select
                  id={`${idPrefix}-window`}
                  value={timeWindow}
                  onChange={(e) => setTimeWindow(e.target.value)}
                  className="min-h-[44px] w-full border border-[#DCE4E8] bg-white px-3.5 py-2.5 text-sm text-[#1A2930] focus:border-[#009AB4] focus:outline-none dark:border-[#263B45] dark:bg-[#0F191E] dark:text-[#F4F7F8]"
                >
                  {TIME_WINDOWS.map((win) => (
                    <option key={win} value={win}>
                      {win}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        )}

        {/* Step 4: Contact & Review Summary */}
        {step === 4 && (
          <div key="step-4" className="maperu-wizard-step space-y-5">
            <div>
              <h3
                ref={stepHeadingRef}
                tabIndex={-1}
                className="font-heading text-lg font-bold tracking-[0.03em] text-[#1A2930] uppercase focus:outline-none dark:text-[#F4F7F8]"
              >
                4. Contact &amp; Review Summary
              </h3>
              <p className="mt-1 text-sm text-[#4A5D66] dark:text-[#B6C6CE]">
                Add your contact details, review your request, then send straight to WhatsApp.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor={`${idPrefix}-name`}
                  className="mb-1.5 block text-xs font-semibold tracking-[0.06em] text-[#1A2930] uppercase dark:text-[#F4F7F8]"
                >
                  Your Name <span className="text-[#007A8F]">*</span>
                </label>
                <input
                  ref={nameRef}
                  id={`${idPrefix}-name`}
                  type="text"
                  autoComplete="name"
                  value={formData.customerName}
                  onChange={(e) => updateField('customerName', e.target.value)}
                  placeholder="e.g. Sipho Ndlovu"
                  aria-invalid={Boolean(errors.customerName)}
                  aria-describedby={errors.customerName ? `${idPrefix}-err-name` : undefined}
                  className="min-h-[44px] w-full border border-[#DCE4E8] bg-white px-3.5 py-2.5 text-sm text-[#1A2930] placeholder:text-[#4A5D66]/70 focus:border-[#009AB4] focus:outline-none dark:border-[#263B45] dark:bg-[#0F191E] dark:text-[#F4F7F8] dark:placeholder:text-[#8DA2AC]"
                />
                <InlineError message={errors.customerName} id={`${idPrefix}-err-name`} />
              </div>

              <div>
                <label
                  htmlFor={`${idPrefix}-phone`}
                  className="mb-1.5 block text-xs font-semibold tracking-[0.06em] text-[#1A2930] uppercase dark:text-[#F4F7F8]"
                >
                  Your Phone / WhatsApp Number <span className="text-[#007A8F]">*</span>
                </label>
                <input
                  ref={phoneRef}
                  id={`${idPrefix}-phone`}
                  type="tel"
                  autoComplete="tel"
                  value={formData.customerPhone}
                  onChange={(e) => updateField('customerPhone', e.target.value)}
                  placeholder="e.g. 065 981 4474"
                  aria-invalid={Boolean(errors.customerPhone)}
                  aria-describedby={errors.customerPhone ? `${idPrefix}-err-phone` : undefined}
                  className="min-h-[44px] w-full border border-[#DCE4E8] bg-white px-3.5 py-2.5 text-sm text-[#1A2930] placeholder:text-[#4A5D66]/70 focus:border-[#009AB4] focus:outline-none dark:border-[#263B45] dark:bg-[#0F191E] dark:text-[#F4F7F8] dark:placeholder:text-[#8DA2AC]"
                />
                <InlineError message={errors.customerPhone} id={`${idPrefix}-err-phone`} />
              </div>
            </div>

            {/* Structured review card */}
            <div className="border border-[#DCE4E8] border-l-4 border-l-[#1A2930] bg-[#F4F7F8] dark:border-[#263B45] dark:border-l-[#009AB4] dark:bg-[#132026]">
              <div className="border-b border-[#DCE4E8] px-4 py-2.5 dark:border-[#263B45]">
                <p className="font-heading text-xs font-bold tracking-[0.08em] text-[#1A2930] uppercase dark:text-[#F4F7F8]">
                  Booking Request Summary
                </p>
              </div>
              <dl className="divide-y divide-[#DCE4E8] text-sm dark:divide-[#263B45]">
                <div className="flex items-start justify-between gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <dt className="text-[11px] font-semibold tracking-[0.08em] text-[#4A5D66] uppercase dark:text-[#B6C6CE]">
                      Service(s) Needed
                    </dt>
                    <dd className="mt-0.5 font-medium text-[#1A2930] dark:text-[#F4F7F8]">
                      {selectedServices.join(', ') || 'General Inquiry'}
                    </dd>
                  </div>
                  <button
                    type="button"
                    onClick={() => goToStep(1)}
                    className="min-h-[36px] shrink-0 px-2 text-xs font-semibold tracking-[0.06em] text-[#007A8F] uppercase hover:text-[#1A2930] hover:underline dark:text-[#2AC2DC] dark:hover:text-white"
                  >
                    Edit
                  </button>
                </div>

                <div className="flex items-start justify-between gap-3 px-4 py-3">
                  <div className="min-w-0 space-y-1">
                    <dt className="text-[11px] font-semibold tracking-[0.08em] text-[#4A5D66] uppercase dark:text-[#B6C6CE]">
                      Vehicle &amp; Service Mode
                    </dt>
                    <dd className="font-medium text-[#1A2930] dark:text-[#F4F7F8]">
                      {formData.assistanceType || 'To be confirmed'} — {vehicleSummary || 'Not specified'}
                    </dd>
                    {formData.issueDescription.trim() && (
                      <dd className="text-xs leading-relaxed text-[#4A5D66] dark:text-[#B6C6CE]">
                        {formData.issueDescription.trim()}
                      </dd>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => goToStep(2)}
                    className="min-h-[36px] shrink-0 px-2 text-xs font-semibold tracking-[0.06em] text-[#007A8F] uppercase hover:text-[#1A2930] hover:underline dark:text-[#2AC2DC] dark:hover:text-white"
                  >
                    Edit
                  </button>
                </div>

                <div className="flex items-start justify-between gap-3 px-4 py-3">
                  <div className="min-w-0 space-y-1">
                    <dt className="text-[11px] font-semibold tracking-[0.08em] text-[#4A5D66] uppercase dark:text-[#B6C6CE]">
                      Location &amp; Timing
                    </dt>
                    <dd className="font-medium text-[#1A2930] dark:text-[#F4F7F8]">
                      {formData.locationArea.trim() || SITE.location.display}
                    </dd>
                    <dd className="text-xs text-[#4A5D66] dark:text-[#B6C6CE]">
                      Urgency: {formData.urgency || 'Normal'}
                      {effectiveData.preferredDateTime ? ` · ${effectiveData.preferredDateTime}` : ''}
                    </dd>
                  </div>
                  <button
                    type="button"
                    onClick={() => goToStep(3)}
                    className="min-h-[36px] shrink-0 px-2 text-xs font-semibold tracking-[0.06em] text-[#007A8F] uppercase hover:text-[#1A2930] hover:underline dark:text-[#2AC2DC] dark:hover:text-white"
                  >
                    Edit
                  </button>
                </div>
              </dl>
            </div>

            {/* Submission actions */}
            <div className="space-y-3 pt-1">
              <a
                href={primaryWaUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleWhatsAppClick}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 bg-[#007A8F] px-5 py-3 text-center text-xs font-semibold tracking-[0.08em] text-white uppercase transition-colors hover:bg-[#1A2930] dark:bg-[#009AB4] dark:text-[#0B1317] dark:hover:bg-[#2AC2DC]"
              >
                <MessageSquare className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Send Booking via WhatsApp ({SITE.phones.primary.display})</span>
              </a>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <a
                  href={secondaryWaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={handleWhatsAppClick}
                  className="flex min-h-[44px] items-center justify-center gap-2 border border-[#1A2930] bg-white px-4 py-2.5 text-center text-xs font-semibold tracking-[0.06em] text-[#1A2930] uppercase transition-colors hover:bg-[#1A2930] hover:text-white dark:border-[#2AC2DC] dark:bg-[#0F191E] dark:text-[#F4F7F8] dark:hover:bg-[#009AB4] dark:hover:text-[#0B1317]"
                >
                  <MessageSquare className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Send to {SITE.phones.secondary.display} on WhatsApp</span>
                </a>

                <button
                  type="button"
                  onClick={handleCopySummary}
                  className="flex min-h-[44px] items-center justify-center gap-2 border border-[#DCE4E8] bg-[#F4F7F8] px-4 py-2.5 text-xs font-semibold tracking-[0.06em] text-[#1A2930] uppercase transition-colors hover:border-[#009AB4] hover:text-[#007A8F] dark:border-[#263B45] dark:bg-[#132026] dark:text-[#F4F7F8] dark:hover:border-[#009AB4] dark:hover:text-[#2AC2DC]"
                >
                  {copied ? (
                    <>
                      <Check className="h-4 w-4 shrink-0 text-[#007A8F] dark:text-[#2AC2DC]" aria-hidden="true" />
                      <span>Summary Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4 shrink-0 text-[#007A8F] dark:text-[#2AC2DC]" aria-hidden="true" />
                      <span>Copy Booking Summary</span>
                    </>
                  )}
                </button>
              </div>

              <div className="min-h-[18px]" aria-live="polite" role="status">
                {copyAnnouncement && (
                  <p className="text-xs font-medium text-[#007A8F] dark:text-[#2AC2DC]">{copyAnnouncement}</p>
                )}
              </div>

              <p className="text-[11px] leading-relaxed text-[#4A5D66] dark:text-[#B6C6CE]">
                WhatsApp opens with your booking summary pre-filled so you can review and send. No prices are
                charged online — we confirm availability and inspect before starting any work.
              </p>
            </div>
          </div>
        )}

        {/* Navigation footer */}
        <div className="mt-6 flex items-center justify-between gap-3 border-t border-[#DCE4E8] pt-5 dark:border-[#263B45]">
          {step > 1 ? (
            <button
              type="button"
              onClick={handleBack}
              className="inline-flex min-h-[44px] items-center gap-2 border border-[#DCE4E8] bg-white px-4 py-2.5 text-xs font-semibold tracking-[0.08em] text-[#1A2930] uppercase transition-colors hover:border-[#009AB4] hover:text-[#007A8F] dark:border-[#263B45] dark:bg-[#0F191E] dark:text-[#F4F7F8] dark:hover:border-[#009AB4] dark:hover:text-[#2AC2DC]"
            >
              <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Back</span>
            </button>
          ) : (
            <span className="text-xs font-medium text-[#4A5D66] dark:text-[#B6C6CE]">
              Or call{' '}
              <a
                href={SITE.phones.primary.tel}
                className="font-semibold text-[#007A8F] underline-offset-2 hover:underline dark:text-[#2AC2DC]"
              >
                {SITE.phones.primary.display}
              </a>
            </span>
          )}

          {step < 4 && (
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex min-h-[44px] items-center gap-2 bg-[#1A2930] px-6 py-2.5 text-xs font-semibold tracking-[0.08em] text-white uppercase transition-colors hover:bg-[#007A8F] dark:bg-[#009AB4] dark:text-[#0B1317] dark:hover:bg-[#2AC2DC]"
            >
              <span>Next</span>
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
