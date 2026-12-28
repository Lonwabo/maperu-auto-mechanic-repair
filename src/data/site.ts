export interface PhoneContact {
  display: string;
  tel: string;
  e164: string;
  whatsappBase: string;
}

export type ServiceIconName =
  | 'Gauge'
  | 'Disc3'
  | 'Activity'
  | 'Zap'
  | 'BatteryWarning'
  | 'Wrench'
  | 'CircleDot'
  | 'ShieldAlert';

export type ServiceImageKey =
  | 'service-engine'
  | 'service-brakes'
  | 'service-suspension'
  | 'service-electrical'
  | 'service-mobile'
  | 'service-tyre';

export interface ServiceItem {
  id: string;
  slug: string;
  name: string;
  shortSummary: string;
  description: string;
  signs: [string, string, string];
  iconName: ServiceIconName;
  imageKey: ServiceImageKey;
  whatsappPrefill: string;
}

export interface NavItem {
  label: string;
  href: string;
}

export const SITE = {
  businessName: 'MAPERU Auto Mechanic Repair',
  primaryHeadline: 'WE REPAIR ALL MAKES',
  trustHighlights: ['MOBILE SERVICE', 'GUARANTEED WORK'] as const,
  tagline: 'Your Vehicle, Our Priority, Wherever You Are',
  servicesHeading: 'OUR SERVICES',
  callWhatsAppLabel: 'CALL / WHATSAPP',
  inquiriesLabel: 'For Inquiries',
  phones: {
    primary: {
      display: '065 981 4474',
      tel: 'tel:+27659814474',
      e164: '27659814474',
      whatsappBase: 'https://wa.me/27659814474',
    } satisfies PhoneContact,
    secondary: {
      display: '071 410 6850',
      tel: 'tel:+27714106850',
      e164: '27714106850',
      whatsappBase: 'https://wa.me/27714106850',
    } satisfies PhoneContact,
  },
  location: {
    city: 'Butterworth',
    region: 'Eastern Cape',
    country: 'South Africa',
    display: 'Butterworth, Eastern Cape',
  },
  // Optional fields — intentionally blank. Components must render these ONLY when non-empty.
  streetAddress: '' as string,
  email: '' as string,
  operatingHours: '' as string,
  websiteUrl: '' as string,
} as const;

export const NAV_LINKS: readonly NavItem[] = [
  { label: 'Home', href: '/' },
  { label: 'About Us', href: '/about' },
  { label: 'Services', href: '/services' },
  { label: 'Gallery', href: '/gallery' },
  { label: 'Contact Us', href: '/contact' },
] as const;

// Note: Service names below are reproduced verbatim from the official MAPERU flyers.
// Owner can optionally switch #7 ("Tire Brake Downs") and #8 ("All Kinds of Road Side Assistance")
// to South African English spelling ("Tyre Breakdowns" and "All Kinds of Roadside Assistance") later.
export const SERVICES: readonly ServiceItem[] = [
  {
    id: 'engine-overhauls',
    slug: 'engine-overhauls',
    name: 'Engine Overhauls',
    shortSummary: 'Thorough engine diagnostics, teardown, and rebuild work for all makes.',
    description:
      'When an engine loses compression, knocks under load, or burns oil excessively, a careful inspection is the first step. We diagnose the root cause across petrol and diesel engines and carry out structured overhaul work with clear communication.',
    signs: [
      'Persistent knocking, rattling, or tapping from the engine block',
      'Noticeable power loss, misfiring, or heavy exhaust smoke',
      'Repeated overheating or unexplained oil and coolant consumption',
    ],
    iconName: 'Gauge',
    imageKey: 'service-engine',
    whatsappPrefill:
      'Hi MAPERU Auto Mechanic Repair, I would like to inquire about Engine Overhauls for my vehicle.',
  },
  {
    id: 'brakes-and-disc',
    slug: 'brakes-and-disc',
    name: 'Brakes and Disc',
    shortSummary: 'Brake pad, disc, and stopping-system checks and replacements.',
    description:
      'Reliable braking is critical on Eastern Cape roads. We inspect pads, discs, calipers, and related hardware across all vehicle makes, explain what genuinely needs replacement, and test stopping feel carefully before handover.',
    signs: [
      'Squealing, scraping, or grinding noise when pressing the brake pedal',
      'Steering wheel vibration or pulsation while slowing down',
      'Soft pedal feel, longer stopping distance, or pulling to one side',
    ],
    iconName: 'Disc3',
    imageKey: 'service-brakes',
    whatsappPrefill:
      'Hi MAPERU Auto Mechanic Repair, I would like to inquire about Brakes and Disc inspection or replacement.',
  },
  {
    id: 'suspension',
    slug: 'suspension',
    name: 'Suspension',
    shortSummary: 'Shocks, control arms, bushes, and stability repairs for a composed ride.',
    description:
      'Rough patches and potholes take a toll on suspension components. We inspect shocks, struts, ball joints, bushes, and steering linkages to restore control, even tyre wear, and confident road handling.',
    signs: [
      'Clunking or knocking over bumps, speed humps, or rough surfaces',
      'Excessive bouncing, body roll, or nose-diving under braking',
      'Uneven tyre wear or steering that feels loose or off-centre',
    ],
    iconName: 'Activity',
    imageKey: 'service-suspension',
    whatsappPrefill:
      'Hi MAPERU Auto Mechanic Repair, I would like to inquire about Suspension inspection or repairs.',
  },
  {
    id: 'indicators',
    slug: 'indicators',
    name: 'Indicators',
    shortSummary: 'Fault-tracing and repair for turn signals, hazards, and wiring.',
    description:
      'Non-working indicators put you and other road users at risk. Instead of guessing, we trace the circuit properly — checking bulbs, relays, fuses, switches, and connectors — and test every signal with you afterward.',
    signs: [
      'Turn signals flashing abnormally fast or not illuminating at all',
      'Hazard lights failing to activate on one or both sides',
      'Intermittent indicator operation or blown indicator fuses',
    ],
    iconName: 'Zap',
    imageKey: 'service-electrical',
    whatsappPrefill:
      'Hi MAPERU Auto Mechanic Repair, I need help with my vehicle Indicators.',
  },
  {
    id: 'non-starting-vehicles',
    slug: 'non-starting-vehicles',
    name: 'Non Starting Vehicles',
    shortSummary: 'On-site mobile fault finding for cars and bakkies that will not start.',
    description:
      'Whether your engine cranks without firing or makes no sound at all, we work through battery, starter, ignition, fuel delivery, and electrical checks systematically to identify why the vehicle will not start and get it running again.',
    signs: [
      'Clicking sound or complete silence when turning the key or pressing start',
      'Engine cranks slowly or turns over continuously without catching',
      'Sudden stalling with warning lights on the dashboard',
    ],
    iconName: 'BatteryWarning',
    imageKey: 'service-electrical',
    whatsappPrefill:
      'Hi MAPERU Auto Mechanic Repair, my vehicle is not starting and I need assistance.',
  },
  {
    id: 'mobile-repair-services',
    slug: 'mobile-repair-services',
    name: 'Mobile Repair Services',
    shortSummary: 'We come directly to your home, workplace, or roadside in and around Butterworth.',
    description:
      'We operate as a dedicated mobile outcall mechanic service, bringing practical diagnostic and repair capability directly to your home, workplace, or roadside location across Butterworth and surrounding Eastern Cape areas.',
    signs: [
      'Vehicle is stranded at home, work, or on the roadside',
      'Unsafe to drive due to mechanical, braking, or electrical issues',
      'You need a convenient on-site assessment before towing anywhere',
    ],
    iconName: 'Wrench',
    imageKey: 'service-mobile',
    whatsappPrefill:
      'Hi MAPERU Auto Mechanic Repair, I would like to request Mobile Repair Services at my location.',
  },
  {
    id: 'tire-brake-downs',
    slug: 'tire-brake-downs',
    name: 'Tire Brake Downs',
    shortSummary: 'Roadside tyre breakdown help and safe wheel-change assistance.',
    description:
      'A flat or damaged tyre leaves you vulnerable on the roadside. Reach out with your location and vehicle type for prompt, careful assistance to handle the tyre breakdown and get you safely back on your way.',
    signs: [
      'Sudden puncture, blowout, or rapid loss of tyre pressure',
      'Damaged rim or sidewall after hitting a pothole or kerb',
      'Missing or seized wheel-change tools when stranded on the road',
    ],
    iconName: 'CircleDot',
    imageKey: 'service-tyre',
    whatsappPrefill:
      'Hi MAPERU Auto Mechanic Repair, I have a Tire Brake Down and need assistance.',
  },
  {
    id: 'roadside-assistance',
    slug: 'roadside-assistance',
    name: 'All Kinds of Road Side Assistance',
    shortSummary: 'Practical call-out support when unexpected breakdowns happen.',
    description:
      'Breakdowns rarely happen at a convenient time. Contact us directly on Call or WhatsApp with your location and what the vehicle is doing, and we will guide you on immediate safety and come out with the right support.',
    signs: [
      'Unexpected breakdown on the highway, town road, or rural route',
      'Electrical fault, warning light, or sudden mechanical loss of drive',
      'Needing fast, straightforward mechanical triage where you are stopped',
    ],
    iconName: 'ShieldAlert',
    imageKey: 'service-mobile',
    whatsappPrefill:
      'Hi MAPERU Auto Mechanic Repair, I need All Kinds of Road Side Assistance.',
  },
] as const;

export function buildWhatsAppUrl(
  message?: string,
  phone: PhoneContact = SITE.phones.primary,
): string {
  if (!message || !message.trim()) {
    return phone.whatsappBase;
  }
  return `${phone.whatsappBase}?text=${encodeURIComponent(message.trim())}`;
}
