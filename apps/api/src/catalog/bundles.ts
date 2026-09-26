import { ServiceCategory } from '@prisma/client';

/**
 * "Frequently booked together" scoring.
 *
 * Pure functions (no I/O) so the rules are easy to test and tune. The catalog
 * service passes in the product being viewed, the bookable candidates and
 * co-booking counts from real bookings; this module ranks the candidates.
 *
 * Ranking signals, strongest first:
 *   1. Co-bookings — travellers who booked the base product also booked this one.
 *   2. Same trip area — a flight to Pokhara pairs with Pokhara paragliding, and
 *      with Annapurna treks that start from Pokhara.
 *   3. Category fit — transport pairs with activities and stays, activities
 *      pair with other activities, stays and transport, and so on.
 * Picks are then diversified so one bundle never offers the same activity twice.
 */

export type BundleReason = 'bought_together' | 'getting_there' | 'stay' | 'same_area' | 'popular';

export interface BundleCandidate {
  id: string;
  category: ServiceCategory;
  location: string;
  title: string;
}

export interface RankedCandidate<T extends BundleCandidate> {
  item: T;
  score: number;
  reason: BundleReason;
  /** Display name of the area the item is in (or arrives at), e.g. "Pokhara". */
  area: string | null;
}

interface AreaDef {
  name: string;
  aliases: string[];
  /** Transport hubs travellers pass through to reach this area. */
  hubs: string[];
}

// Keys are canonical area ids; aliases match whole words in locations and titles.
const AREAS: Record<string, AreaDef> = {
  pokhara: { name: 'Pokhara', aliases: ['pokhara', 'phewa', 'sarangkot', 'lakeside', 'begnas'], hubs: [] },
  annapurna: { name: 'Annapurna', aliases: ['annapurna', 'poon hill', 'ghorepani', 'manang', 'thorong', 'mardi'], hubs: ['pokhara'] },
  mustang: { name: 'Mustang', aliases: ['mustang', 'jomsom', 'muktinath', 'lo manthang', 'kagbeni'], hubs: ['pokhara'] },
  everest: { name: 'Everest', aliases: ['everest', 'khumbu', 'lukla', 'namche', 'gokyo', 'ebc'], hubs: ['kathmandu'] },
  kathmandu: { name: 'Kathmandu', aliases: ['kathmandu', 'thamel', 'bhaktapur', 'patan', 'lalitpur', 'nagarkot', 'boudha', 'boudhanath', 'swayambhu'], hubs: [] },
  chitwan: { name: 'Chitwan', aliases: ['chitwan', 'sauraha', 'bharatpur'], hubs: [] },
  lumbini: { name: 'Lumbini', aliases: ['lumbini', 'bhairahawa'], hubs: [] },
  manaslu: { name: 'Manaslu', aliases: ['manaslu'], hubs: ['kathmandu'] },
  langtang: { name: 'Langtang', aliases: ['langtang'], hubs: ['kathmandu'] },
  bhotekoshi: { name: 'Bhote Koshi', aliases: ['bhote koshi', 'bhotekoshi'], hubs: ['kathmandu'] },
};

// Distinct activities; a bundle offers each at most once (two paragliding flights is not a combo).
const ACTIVITIES = ['paraglid', 'bungee', 'raft', 'kayak', 'zip', 'canyon', 'safari', 'heli', 'ultralight', 'boat', 'cycl', 'bik', 'yoga', 'cook'];

const TRANSPORT = new Set<ServiceCategory>([ServiceCategory.FLIGHT, ServiceCategory.BUS]);

/** How well a candidate category complements the base category (0–30). */
const FIT: Record<ServiceCategory, Partial<Record<ServiceCategory, number>>> = {
  FLIGHT: { ADVENTURE: 30, HOTEL: 28, TOUR_TRAVEL: 24, TREKKING: 22, SPIRITUAL_CULTURAL: 20, TOUR_PACKAGE: 18, EXPEDITION: 10 },
  BUS: { ADVENTURE: 30, HOTEL: 28, TOUR_TRAVEL: 24, TREKKING: 22, SPIRITUAL_CULTURAL: 20, TOUR_PACKAGE: 18, EXPEDITION: 10 },
  HOTEL: { ADVENTURE: 30, TOUR_TRAVEL: 26, SPIRITUAL_CULTURAL: 24, FLIGHT: 22, BUS: 22, TREKKING: 16, TOUR_PACKAGE: 10, EXPEDITION: 6 },
  ADVENTURE: { ADVENTURE: 26, HOTEL: 26, FLIGHT: 24, BUS: 22, TOUR_TRAVEL: 20, SPIRITUAL_CULTURAL: 14, TREKKING: 12, TOUR_PACKAGE: 12, EXPEDITION: 4 },
  TREKKING: { FLIGHT: 30, HOTEL: 26, BUS: 22, ADVENTURE: 22, SPIRITUAL_CULTURAL: 16, TOUR_TRAVEL: 14, TOUR_PACKAGE: 6, EXPEDITION: 6, TREKKING: 4 },
  EXPEDITION: { FLIGHT: 30, HOTEL: 26, BUS: 16, SPIRITUAL_CULTURAL: 12, ADVENTURE: 10, TOUR_TRAVEL: 10, TREKKING: 8 },
  TOUR_PACKAGE: { ADVENTURE: 28, FLIGHT: 24, BUS: 18, TOUR_TRAVEL: 18, HOTEL: 16, SPIRITUAL_CULTURAL: 16, TREKKING: 10 },
  SPIRITUAL_CULTURAL: { HOTEL: 26, TOUR_TRAVEL: 24, ADVENTURE: 22, FLIGHT: 22, BUS: 20, TREKKING: 12, TOUR_PACKAGE: 12, SPIRITUAL_CULTURAL: 10 },
  TOUR_TRAVEL: { HOTEL: 28, ADVENTURE: 24, FLIGHT: 22, BUS: 22, SPIRITUAL_CULTURAL: 18, TOUR_TRAVEL: 12, TREKKING: 12, TOUR_PACKAGE: 10 },
};

const CO_BOOKING_WEIGHT = 100;
const SAME_AREA_WEIGHT = 40;
const MAX_PER_CATEGORY = 2;

function aliasPattern(alias: string): RegExp {
  return new RegExp(`\\b${alias.replace(/\s+/g, '\\s+')}\\b`, 'i');
}

/** Canonical area ids mentioned in a piece of text, in order of appearance. */
export function areasIn(text: string): string[] {
  const found: Array<{ id: string; at: number }> = [];
  for (const [id, def] of Object.entries(AREAS)) {
    let first = -1;
    for (const alias of def.aliases) {
      const m = aliasPattern(alias).exec(text);
      if (m && (first === -1 || m.index < first)) first = m.index;
    }
    if (first !== -1) found.push({ id, at: first });
  }
  return found.sort((a, b) => a.at - b.at).map((f) => f.id);
}

/**
 * A "Kathmandu to Pokhara" style route, regardless of category — some operators
 * list tourist buses under Tours & Travel rather than Bus.
 */
export function routeOf(location: string): { from: string; to: string } | null {
  const m = /^(.*?)\s+to\s+(.*)$/i.exec(location.trim());
  if (!m) return null;
  return { from: m[1].trim(), to: m[2].replace(/\(.*?\)/g, '').trim() };
}

export function isTransport(p: Pick<BundleCandidate, 'category' | 'location'>): boolean {
  return TRANSPORT.has(p.category) || routeOf(p.location) !== null;
}

/** Area id a product sits in — for transport, where it arrives. */
function ownArea(p: Pick<BundleCandidate, 'location' | 'title'>): string | null {
  const route = routeOf(p.location);
  if (route) return areasIn(route.to)[0] ?? null;
  return areasIn(p.location)[0] ?? areasIn(p.title)[0] ?? null;
}

/**
 * The trip areas a product belongs to. Transport belongs to its destination
 * plus every area reached through it (a flight to Pokhara serves Annapurna and
 * Mustang trips too). Everything else belongs to its own area plus the hubs
 * used to reach it (an Everest trek also means time in Kathmandu).
 */
export function tripAreas(p: Pick<BundleCandidate, 'category' | 'location' | 'title'>): Set<string> {
  const areas = new Set<string>();
  const route = routeOf(p.location);

  if (route) {
    for (const dest of areasIn(route.to)) {
      areas.add(dest);
      for (const [id, def] of Object.entries(AREAS)) {
        if (def.hubs.includes(dest)) areas.add(id);
      }
    }
    return areas;
  }

  const own = areasIn(p.location);
  for (const id of own.length ? own : areasIn(p.title)) {
    areas.add(id);
    for (const hub of AREAS[id].hubs) areas.add(hub);
  }
  return areas;
}

/** Display name for the area a product is in (or arrives at), e.g. "Pokhara". */
export function primaryAreaName(p: Pick<BundleCandidate, 'location' | 'title'>): string | null {
  const id = ownArea(p);
  return id ? AREAS[id].name : null;
}

const ACTIVITY_PATTERN = new RegExp(`\\b(${ACTIVITIES.join('|')})`, 'i');

function activityOf(title: string): string | null {
  return ACTIVITY_PATTERN.exec(title)?.[1].toLowerCase() ?? null;
}

export function rankBundleCandidates<T extends BundleCandidate>(
  base: BundleCandidate,
  candidates: T[],
  coBookings: Map<string, number>,
  limit = 4,
): RankedCandidate<T>[] {
  const baseAreas = tripAreas(base);
  const baseOwn = ownArea(base);
  const baseIsTransport = isTransport(base);
  // Route-style products listed under another category behave like a bus.
  const fitKey = (p: BundleCandidate, transport: boolean) =>
    transport && !TRANSPORT.has(p.category) ? ServiceCategory.BUS : p.category;
  const baseFit = FIT[fitKey(base, baseIsTransport)] ?? {};

  const scored: RankedCandidate<T>[] = [];
  for (const item of candidates) {
    if (item.id === base.id) continue;

    const itemIsTransport = isTransport(item);
    // Two ways of getting to the same place never make a bundle.
    if (baseIsTransport && itemIsTransport) continue;

    const coCount = coBookings.get(item.id) ?? 0;
    // Related when one product sits in the other's trip area (its own area or a hub
    // it is reached through). Merely sharing a hub is not enough: an Everest trek and
    // a Manaslu expedition both start in Kathmandu but are not one trip.
    const itemOwn = ownArea(item);
    const sharesArea =
      (itemOwn !== null && baseAreas.has(itemOwn)) || (baseOwn !== null && tripAreas(item).has(baseOwn));

    // Transport only helps when it actually goes where the trip is.
    if (itemIsTransport && !sharesArea && coCount === 0) continue;

    const fit = baseFit[fitKey(item, itemIsTransport)] ?? 0;
    const score = coCount * CO_BOOKING_WEIGHT + (sharesArea ? SAME_AREA_WEIGHT : 0) + fit;
    if (score <= 0) continue;

    let reason: BundleReason;
    if (coCount > 0) reason = 'bought_together';
    else if (itemIsTransport) reason = 'getting_there';
    else if (item.category === ServiceCategory.HOTEL) reason = 'stay';
    else if (sharesArea) reason = 'same_area';
    else reason = 'popular';

    scored.push({ item, score, reason, area: primaryAreaName(item) });
  }

  scored.sort((a, b) => b.score - a.score || a.item.title.localeCompare(b.item.title));

  // A shorter bundle beats one that repeats itself, so repeats are dropped outright.
  const baseActivity = activityOf(base.title);
  const activities = new Set<string>(baseActivity ? [baseActivity] : []);
  const perCategory = new Map<ServiceCategory, number>();
  const picked: RankedCandidate<T>[] = [];

  for (const entry of scored) {
    if (picked.length === limit) break;
    const used = perCategory.get(entry.item.category) ?? 0;
    if (used >= MAX_PER_CATEGORY) continue;
    const activity = activityOf(entry.item.title);
    if (activity && activities.has(activity)) continue;
    perCategory.set(entry.item.category, used + 1);
    if (activity) activities.add(activity);
    picked.push(entry);
  }

  return picked;
}
