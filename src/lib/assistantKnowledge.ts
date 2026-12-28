import { SERVICES, SITE, buildWhatsAppUrl, type ServiceItem } from '../data/site';

export interface AssistantAction {
  label: string;
  href: string;
  kind: 'book' | 'whatsapp' | 'call' | 'link';
  external?: boolean;
}

export interface AssistantReply {
  text: string;
  matchedServices: ServiceItem[];
  actions: AssistantAction[];
  source: 'knowledge' | 'remote';
}

interface SymptomRule {
  serviceSlug: string;
  keywords: readonly string[];
  triageTip: string;
}

const SYMPTOM_RULES: readonly SymptomRule[] = [
  {
    serviceSlug: 'engine-overhauls',
    keywords: [
      'engine',
      'overhaul',
      'rebuild',
      'knock',
      'knocking',
      'smoke',
      'smoking',
      'overheat',
      'overheating',
      'misfire',
      'misfiring',
      'power loss',
      'oil leak',
      'head gasket',
      'compression',
      'tappet',
      'piston',
      'timing',
    ],
    triageTip:
      'If the engine is overheating, switch off safely as soon as possible and never open the coolant cap while hot.',
  },
  {
    serviceSlug: 'brakes-and-disc',
    keywords: [
      'brake',
      'brakes',
      'disc',
      'discs',
      'disk',
      'rotor',
      'pad',
      'pads',
      'squeal',
      'squealing',
      'grind',
      'grinding',
      'stopping',
      'caliper',
      'pedal',
      'vibration when braking',
      'abs',
    ],
    triageTip:
      'If braking feels weak, spongy, or makes a metal-on-metal grinding sound, keep speeds low or avoid driving until inspected.',
  },
  {
    serviceSlug: 'suspension',
    keywords: [
      'suspension',
      'shock',
      'shocks',
      'strut',
      'struts',
      'clunk',
      'clunking',
      'bump',
      'bumps',
      'bounce',
      'bouncing',
      'control arm',
      'ball joint',
      'bush',
      'bushes',
      'bushing',
      'steering',
      'pulling',
      'wobble',
      'rattling underneath',
      'alignment',
    ],
    triageTip:
      'Noticeable knocking, steering play, or pulling to one side warrants a suspension check before long-distance trips.',
  },
  {
    serviceSlug: 'indicators',
    keywords: [
      'indicator',
      'indicators',
      'turn signal',
      'signal',
      'blinker',
      'blinkers',
      'hazard',
      'hazards',
      'flashing fast',
      'relay',
      'fuse',
      'wiring',
      'light',
      'lights',
      'electrical',
    ],
    triageTip:
      'Check if hazard lights also fail — that often helps pinpoint whether the fault is in a bulb, fuse, relay, or wiring.',
  },
  {
    serviceSlug: 'non-starting-vehicles',
    keywords: [
      'won\'t start',
      'wont start',
      'not starting',
      'non starting',
      'no start',
      'crank',
      'cranking',
      'starter',
      'dead battery',
      'battery',
      'flat battery',
      'clicking',
      'click',
      'ignition',
      'stalled',
      'stall',
      'died',
      'refuses to start',
    ],
    triageTip:
      'Avoid cranking repeatedly if it is not catching, and make sure the vehicle is safely in Park/Neutral with the handbrake on.',
  },
  {
    serviceSlug: 'mobile-repair-services',
    keywords: [
      'mobile',
      'come out',
      'call out',
      'callout',
      'home',
      'workplace',
      'office',
      'at my house',
      'on site',
      'on-site',
      'travel',
      'driveway',
      'visit',
    ],
    triageTip:
      'Share your exact Butterworth area or landmark, vehicle make/model, and what the car is doing so we can plan the call-out.',
  },
  {
    serviceSlug: 'tire-brake-downs',
    keywords: [
      'tyre',
      'tire',
      'flat',
      'puncture',
      'blowout',
      'wheel',
      'spare',
      'rim',
      'deflated',
      'jack',
      'wheel nut',
      'bolt',
    ],
    triageTip:
      'Pull well off the road onto level ground if safe, switch on your hazard lights, and stay clear of passing traffic.',
  },
  {
    serviceSlug: 'roadside-assistance',
    keywords: [
      'roadside',
      'road side',
      'breakdown',
      'broke down',
      'broken down',
      'stranded',
      'stuck',
      'highway',
      'n2',
      'emergency',
      'assistance',
      'help now',
      'tow',
    ],
    triageTip:
      'Prioritise safety first: turn on hazards, stay visible away from the roadway, and share a WhatsApp location pin if you can.',
  },
];

export const QUICK_PROMPTS: readonly string[] = [
  "My car won't start",
  'Brakes are grinding',
  'Flat tyre roadside',
  'Indicators stopped working',
  'Need a mobile mechanic',
] as const;

function getServiceBySlug(slug: string): ServiceItem | undefined {
  return SERVICES.find((service) => service.slug === slug);
}

function buildServiceActions(matchedServices: ServiceItem[], userQuery: string): AssistantAction[] {
  const primaryService = matchedServices[0];
  const serviceParam = primaryService ? primaryService.name : 'General Inquiry';
  const bookHref = `/contact?service=${encodeURIComponent(serviceParam)}#booking-wizard`;

  const waMessage = primaryService
    ? `${primaryService.whatsappPrefill}\nMy question: ${userQuery.trim()}`
    : `Hi ${SITE.businessName}, I have a question about my vehicle: ${userQuery.trim()}`;

  const actions: AssistantAction[] = [
    {
      label: primaryService ? 'Book This Service' : 'Book a Service',
      href: bookHref,
      kind: 'book',
    },
    {
      label: `WhatsApp ${SITE.phones.primary.display}`,
      href: buildWhatsAppUrl(waMessage, SITE.phones.primary),
      kind: 'whatsapp',
      external: true,
    },
  ];

  return actions;
}

export function getKnowledgeReply(rawInput: string): AssistantReply {
  const query = rawInput.trim();
  const text = query.toLowerCase();

  if (!query) {
    return {
      text: `Tell me what your vehicle is doing (for example, won't start, grinding brakes, flat tyre, or indicator issues) and I will point you to the right ${SITE.businessName} service in ${SITE.location.display}.`,
      matchedServices: [],
      actions: [
        { label: 'View All Services', href: '/services', kind: 'link' },
        {
          label: `WhatsApp ${SITE.phones.primary.display}`,
          href: buildWhatsAppUrl(
            `Hi ${SITE.businessName}, I would like to inquire about a repair in ${SITE.location.display}.`,
            SITE.phones.primary,
          ),
          kind: 'whatsapp',
          external: true,
        },
      ],
      source: 'knowledge',
    };
  }

  // Handle direct questions about pricing / quotes / estimates without inventing figures.
  if (/(price|cost|quote|how much|charge|fee|rate|discount|special|cheap)/i.test(text)) {
    return {
      text: `We do not list fixed prices here because repair costs depend on your vehicle make, model, and the exact fault found during inspection. Send your details via the Booking Wizard or Call / WhatsApp ${SITE.phones.primary.display} or ${SITE.phones.secondary.display} so we can advise clearly before starting any work.`,
      matchedServices: [],
      actions: [
        { label: 'Book This Service', href: '/contact#booking-wizard', kind: 'book' },
        {
          label: `WhatsApp ${SITE.phones.primary.display}`,
          href: buildWhatsAppUrl(
            `Hi ${SITE.businessName}, I would like to request a quote for my vehicle.`,
            SITE.phones.primary,
          ),
          kind: 'whatsapp',
          external: true,
        },
      ],
      source: 'knowledge',
    };
  }

  // Handle location / area / workshop / hours / address / contact inquiries strictly from verified data.
  if (/(where|location|address|area|butterworth|hours|open|close|email|phone|number|contact|call|workshop|drop[- ]?off|garage|bring my car|walk[- ]?in)/i.test(text)) {
    return {
      text: `${SITE.businessName} operates as a mobile outcall mechanic service across ${SITE.location.display} — we come directly to your home, workplace, or roadside rather than a walk-in workshop. For Inquiries, Call / WhatsApp ${SITE.phones.primary.display} or ${SITE.phones.secondary.display} to confirm availability.`,
      matchedServices: getServiceBySlug('mobile-repair-services')
        ? [getServiceBySlug('mobile-repair-services') as ServiceItem]
        : [],
      actions: [
        { label: 'Contact & Booking', href: '/contact#booking-wizard', kind: 'book' },
        {
          label: `WhatsApp ${SITE.phones.primary.display}`,
          href: buildWhatsAppUrl(
            `Hi ${SITE.businessName}, please confirm your availability in ${SITE.location.display}.`,
            SITE.phones.primary,
          ),
          kind: 'whatsapp',
          external: true,
        },
      ],
      source: 'knowledge',
    };
  }

  // Handle make/model or guarantee questions.
  if (/(make|brand|model|bakkie|toyota|vw|volkswagen|ford|isuzu|hyundai|nissan|bmw|mazda|kia|honda|suzuki)/i.test(text)) {
    return {
      text: `WE REPAIR ALL MAKES — including everyday passenger cars and bakkies. Share your vehicle make, model, and symptoms through the Booking Wizard or Call / WhatsApp ${SITE.phones.primary.display} / ${SITE.phones.secondary.display}.`,
      matchedServices: [],
      actions: [
        { label: 'Book a Service', href: '/contact#booking-wizard', kind: 'book' },
        {
          label: `WhatsApp ${SITE.phones.primary.display}`,
          href: buildWhatsAppUrl(
            `Hi ${SITE.businessName}, I have a vehicle inquiry: ${query}`,
            SITE.phones.primary,
          ),
          kind: 'whatsapp',
          external: true,
        },
      ],
      source: 'knowledge',
    };
  }

  if (/(guarantee|guaranteed|warranty)/i.test(text)) {
    return {
      text: `Yes — ${SITE.businessName} stands behind every repair with GUARANTEED WORK and straightforward post-repair checks. Call or WhatsApp ${SITE.phones.primary.display} or ${SITE.phones.secondary.display} to discuss your specific repair.`,
      matchedServices: [],
      actions: [
        { label: 'Book a Service', href: '/contact#booking-wizard', kind: 'book' },
        {
          label: `WhatsApp ${SITE.phones.primary.display}`,
          href: buildWhatsAppUrl(
            `Hi ${SITE.businessName}, I would like to ask about your repair work.`,
            SITE.phones.primary,
          ),
          kind: 'whatsapp',
          external: true,
        },
      ],
      source: 'knowledge',
    };
  }

  // Score symptom rules against user text.
  const scored = SYMPTOM_RULES.map((rule) => {
    let score = 0;
    for (const kw of rule.keywords) {
      if (text.includes(kw)) {
        score += kw.includes(' ') ? 3 : 2;
      }
    }
    return { rule, score };
  })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score);

  if (scored.length > 0) {
    const topMatches = scored.slice(0, 2);
    const matchedServices = topMatches
      .map((entry) => getServiceBySlug(entry.rule.serviceSlug))
      .filter((s): s is ServiceItem => Boolean(s));

    const names = matchedServices.map((s) => s.name);
    const primaryTip = topMatches[0].rule.triageTip;

    const intro =
      names.length === 1
        ? `Based on what you described, the best match is ${names[0]}.`
        : `Based on what you described, the closest matches are ${names[0]} and ${names[1]}.`;

    return {
      text: `${intro} ${primaryTip} Reach us on Call / WhatsApp ${SITE.phones.primary.display} or ${SITE.phones.secondary.display}, or start a request online.`,
      matchedServices,
      actions: buildServiceActions(matchedServices, query),
      source: 'knowledge',
    };
  }

  // Safe general fallback strictly grounded in site.ts.
  return {
    text: `I can help match your symptoms to our ${SERVICES.length} services — including Engine Overhauls, Brakes and Disc, Suspension, Indicators, Non Starting Vehicles, Mobile Repair Services, Tire Brake Downs, and All Kinds of Road Side Assistance. Share a quick symptom, or contact us directly on ${SITE.phones.primary.display} / ${SITE.phones.secondary.display}.`,
    matchedServices: [],
    actions: [
      { label: 'View Services', href: '/services', kind: 'link' },
      { label: 'Book a Service', href: '/contact#booking-wizard', kind: 'book' },
      {
        label: `WhatsApp ${SITE.phones.primary.display}`,
        href: buildWhatsAppUrl(
          `Hi ${SITE.businessName}, I would like help with my vehicle: ${query}`,
          SITE.phones.primary,
        ),
        kind: 'whatsapp',
        external: true,
      },
    ],
    source: 'knowledge',
  };
}
