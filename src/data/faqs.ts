export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export const FAQS: readonly FaqItem[] = [
  {
    id: 'faq-brands',
    question: 'Which car brands do you repair?',
    answer:
      'We repair all makes and models, including everyday passenger cars and light commercial vehicles/bakkies.',
  },
  {
    id: 'faq-outcall',
    question: 'Do I need to bring my car to a workshop?',
    answer:
      'No — MAPERU Auto Mechanic Repair operates as a mobile outcall service. We come directly to your home, workplace, or roadside location in and around Butterworth, Eastern Cape.',
  },
  {
    id: 'faq-mobile',
    question: "Can you come out to me if my car won't start?",
    answer:
      'Yes. Mobile Repair Services and support for Non Starting Vehicles are core parts of what we do in and around Butterworth. Call or WhatsApp 065 981 4474 or 071 410 6850 with your location and symptoms.',
  },
  {
    id: 'faq-quote',
    question: 'How do I request a quote or check availability?',
    answer:
      'Use the Booking Wizard on our Contact page or reach us directly on Call / WhatsApp. Share your vehicle make, model, and issue so we can advise clearly before starting any work.',
  },
  {
    id: 'faq-guaranteed',
    question: 'Is your work guaranteed?',
    answer:
      'Yes — we stand behind our repairs with guaranteed work and straightforward post-repair checks.',
  },
] as const;
