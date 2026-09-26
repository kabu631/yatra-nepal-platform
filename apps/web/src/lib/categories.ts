/**
 * Display metadata for every product category. Safe to import from client
 * components — it holds strings only (photo keys resolve on the server).
 */

export type CategoryKey =
  | 'TREKKING'
  | 'EXPEDITION'
  | 'ADVENTURE'
  | 'TOUR_PACKAGE'
  | 'SPIRITUAL_CULTURAL'
  | 'TOUR_TRAVEL'
  | 'FLIGHT'
  | 'HOTEL'
  | 'BUS';

export interface CategoryInfo {
  label: string;        // singular badge text, e.g. "Trek"
  plural: string;       // listing heading, e.g. "Treks"
  blurb: string;        // one-line description
  unit: string;         // price unit, e.g. "per person"
  durationUnit: string; // how durationDays reads for this category
  highlightsLabel: string;
}

export const CATEGORIES: Record<CategoryKey, CategoryInfo> = {
  TREKKING: {
    label: 'Trek',
    plural: 'Treks',
    blurb: 'Legendary trails from Everest to Annapurna, teahouse to teahouse.',
    unit: 'per person',
    durationUnit: 'days',
    highlightsLabel: 'Trip highlights',
  },
  EXPEDITION: {
    label: 'Expedition',
    plural: 'Expeditions',
    blurb: 'Summit pushes on Himalayan giants with seasoned high-altitude crews.',
    unit: 'per person',
    durationUnit: 'days',
    highlightsLabel: 'Expedition details',
  },
  ADVENTURE: {
    label: 'Adventure',
    plural: 'Adventures',
    blurb: 'Paragliding, bungee, white water — Nepal at full adrenaline.',
    unit: 'per person',
    durationUnit: 'days',
    highlightsLabel: 'Activity highlights',
  },
  TOUR_PACKAGE: {
    label: 'Tour Package',
    plural: 'Tour Packages',
    blurb: 'All-inclusive journeys with stays, guides and transfers handled.',
    unit: 'per person',
    durationUnit: 'days',
    highlightsLabel: "What's included",
  },
  SPIRITUAL_CULTURAL: {
    label: 'Culture',
    plural: 'Spiritual & Cultural',
    blurb: 'Living temples, stupas, festivals and the birthplace of the Buddha.',
    unit: 'per person',
    durationUnit: 'days',
    highlightsLabel: 'Tour highlights',
  },
  TOUR_TRAVEL: {
    label: 'Day Tour',
    plural: 'Tours & Safaris',
    blurb: 'City walks, jungle safaris, lake days and scenic excursions.',
    unit: 'per person',
    durationUnit: 'days',
    highlightsLabel: 'Tour highlights',
  },
  FLIGHT: {
    label: 'Flight',
    plural: 'Flights',
    blurb: 'Mountain hops and international connections.',
    unit: 'per seat',
    durationUnit: 'h flight',
    highlightsLabel: 'Flight details',
  },
  HOTEL: {
    label: 'Stay',
    plural: 'Hotels & Lodges',
    blurb: 'Heritage hotels, lakeside resorts and mountain lodges.',
    unit: 'per night',
    durationUnit: 'night min.',
    highlightsLabel: 'Amenities & features',
  },
  BUS: {
    label: 'Bus',
    plural: 'Bus Routes',
    blurb: 'Tourist coaches between Nepal’s main hubs.',
    unit: 'per seat',
    durationUnit: 'h journey',
    highlightsLabel: 'Route & bus details',
  },
};

/** Categories shown in the "experiences" catalog (transport and stays have their own pages). */
export const EXPERIENCE_CATEGORIES: CategoryKey[] = [
  'TREKKING',
  'EXPEDITION',
  'ADVENTURE',
  'SPIRITUAL_CULTURAL',
  'TOUR_TRAVEL',
  'TOUR_PACKAGE',
];

export function categoryInfo(category: string): CategoryInfo {
  return (
    CATEGORIES[category as CategoryKey] ?? {
      label: 'Experience',
      plural: 'Experiences',
      blurb: '',
      unit: 'per person',
      durationUnit: 'days',
      highlightsLabel: 'Highlights',
    }
  );
}

export function isCategory(value: string | undefined): value is CategoryKey {
  return !!value && value in CATEGORIES;
}
