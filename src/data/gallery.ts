/**
 * STARTER ILLUSTRATIVE GALLERY DATA
 *
 * The photographs imported below are starter illustrative placeholders showing
 * typical automotive service work, tools, and service scenes. Replace the
 * matching files in `src/assets/` and `src/assets/gallery/` with verified real
 * MAPERU Auto Mechanic Repair photography and update these titles, captions,
 * and alt descriptions before final public launch.
 */
import type { ImageMetadata } from 'astro';

import heroMechanicImg from '../assets/gallery/hero-mechanic.jpg';
import bayOverviewImg from '../assets/gallery/bay-overview.jpg';
import toolsPistonImg from '../assets/gallery/tools-piston.jpg';
import serviceEngineImg from '../assets/gallery/service-engine.jpg';
import serviceBrakesImg from '../assets/gallery/service-brakes.jpg';
import serviceSuspensionImg from '../assets/gallery/service-suspension.jpg';
import serviceElectricalImg from '../assets/gallery/service-electrical.jpg';
import serviceMobileImg from '../assets/gallery/service-mobile.jpg';
import serviceTyreImg from '../assets/gallery/service-tyre.jpg';

export type GalleryCategory =
  | 'All'
  | 'Engine & Mechanical'
  | 'Brakes & Suspension'
  | 'Mobile & Roadside'
  | 'Tools & Inspection';

export const galleryCategories: GalleryCategory[] = [
  'All',
  'Engine & Mechanical',
  'Brakes & Suspension',
  'Mobile & Roadside',
  'Tools & Inspection',
];

export interface GalleryItemData {
  id: string;
  title: string;
  caption: string;
  category: Exclude<GalleryCategory, 'All'>;
  alt: string;
  image: ImageMetadata;
}

export const galleryItems: GalleryItemData[] = [
  {
    id: 'engine-bay-inspection',
    title: 'Engine Bay Inspection',
    caption:
      'Systematic inspection of an open engine bay with precision hand tools to identify mechanical and electrical faults clearly before repair work begins.',
    category: 'Engine & Mechanical',
    alt: 'Auto mechanic inspecting an open vehicle engine bay using hand tools inside a clean, brightly lit service bay',
    image: heroMechanicImg,
  },
  {
    id: 'service-bay-overview',
    title: 'Full Vehicle Inspection',
    caption:
      'Thorough under-vehicle, brake, suspension, and mechanical checks across all makes — keeping safety and reliability first on every job.',
    category: 'Tools & Inspection',
    alt: 'Silver sedan raised on a charcoal hydraulic two-post lift inside a clean, bright automotive service bay',
    image: bayOverviewImg,
  },
  {
    id: 'precision-tools-and-piston',
    title: 'Precision Tools & Engine Components',
    caption:
      'Clean, calibrated hand tools including torque wrenches and chrome spanners ready for accurate assembly and engine overhaul work.',
    category: 'Tools & Inspection',
    alt: 'Overhead close-up of chrome wrenches, a torque wrench, and a clean machined aluminum engine piston on a brushed steel workbench',
    image: toolsPistonImg,
  },
  {
    id: 'engine-overhaul-bench',
    title: 'Engine Overhaul Preparation',
    caption:
      'Engine internal components laid out neatly on a clean workbench for inspection, cleaning, and careful reassembly during overhaul work.',
    category: 'Engine & Mechanical',
    alt: 'Machined aluminum cylinder block and internal engine components arranged neatly on a clean stainless-steel workbench',
    image: serviceEngineImg,
  },
  {
    id: 'brakes-and-disc-service',
    title: 'Brakes & Disc Inspection',
    caption:
      'Close-up inspection of a ventilated brake disc rotor and caliper assembly to ensure consistent stopping performance and safe wear clearances.',
    category: 'Brakes & Suspension',
    alt: 'Close-up of a clean silver ventilated brake disc rotor and dark charcoal caliper mounted on a vehicle hub',
    image: serviceBrakesImg,
  },
  {
    id: 'suspension-assembly',
    title: 'Suspension & Strut Check',
    caption:
      'Coil spring, strut, and control arm inspection inside the wheel arch to diagnose knocks, uneven tyre wear, and handling issues.',
    category: 'Brakes & Suspension',
    alt: 'Close-up of a clean coilover suspension spring, charcoal strut, control arm, and hub inside a vehicle wheel arch',
    image: serviceSuspensionImg,
  },
  {
    id: 'battery-and-indicator-diagnostics',
    title: 'Battery & Indicator Diagnostics',
    caption:
      'Multimeter testing on battery terminals and indicator wiring to resolve non-starting faults and electrical issues accurately.',
    category: 'Engine & Mechanical',
    alt: 'Mechanic hands using a digital multimeter to test a modern car battery terminal and wiring harness in bright daylight',
    image: serviceElectricalImg,
  },
  {
    id: 'mobile-roadside-repair',
    title: 'Mobile Repair & Roadside Assistance',
    caption:
      'Organized on-site diagnostics and roadside support brought directly to parked or stranded vehicles with essential tools ready.',
    category: 'Mobile & Roadside',
    alt: 'Auto mechanic in a clean dark charcoal shirt beside an open steel tool chest next to a parked silver sedan on a wide paved shoulder in daylight',
    image: serviceMobileImg,
  },
  {
    id: 'wheel-and-tyre-breakdown-service',
    title: 'Tyre & Wheel Breakdown Service',
    caption:
      'Careful wheel hub inspection and proper torque-wrench fastening when assisting with tyre breakdowns and roadside wheel changes.',
    category: 'Mobile & Roadside',
    alt: 'Clean vehicle wheel hub, alloy wheel, and tyre service setup with a chrome torque wrench and socket on light grey pavement',
    image: serviceTyreImg,
  },
];
