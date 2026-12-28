// SAMPLE / DRAFT TESTIMONIALS — replace with verified real customer reviews before going live.

export interface TestimonialItem {
  id: string;
  name: string;
  area: string;
  quote: string;
  serviceTag: string;
}

export const TESTIMONIALS: readonly TestimonialItem[] = [
  {
    id: 't-sipho',
    name: 'Sipho M.',
    area: 'Butterworth',
    quote:
      'My bakkie refused to start outside town early in the morning. I called MAPERU, they came out quickly, found the electrical fault right away, and got me moving again. Straightforward and reliable.',
    serviceTag: 'Non Starting Vehicles',
  },
  {
    id: 't-nomvula',
    name: 'Nomvula K.',
    area: 'Msobomvu',
    quote:
      'Needed brakes and discs sorted urgently before driving to East London. They checked everything properly, explained what needed attention in plain language, and finished the job cleanly.',
    serviceTag: 'Brakes and Disc',
  },
  {
    id: 't-thabo',
    name: 'Thabo D.',
    area: 'Butterworth CBD',
    quote:
      "Had a tyre breakdown along the road and didn't have the right tools to swap it safely. Their mobile call-out saved my afternoon. Fast response and friendly, capable work.",
    serviceTag: 'Tire Brake Downs',
  },
  {
    id: 't-ayanda',
    name: 'Ayanda N.',
    area: 'Ibika',
    quote:
      'My indicators stopped working right before a trip. MAPERU traced the wiring issue neatly instead of guessing, fixed it properly, and tested every light with me before I drove off.',
    serviceTag: 'Indicators',
  },
  {
    id: 't-pieter',
    name: 'Pieter V.',
    area: 'Dutywa Road Area',
    quote:
      'Booked an engine overhaul check after persistent knocking and power loss. Everything was well organised, clean, and clearly communicated from start to finish. Good to have a mechanic you can actually trust.',
    serviceTag: 'Engine Overhauls',
  },
] as const;
