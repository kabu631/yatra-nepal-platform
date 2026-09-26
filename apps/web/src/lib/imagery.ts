import type { StaticImageData } from 'next/image';
import { photos, type Photo, type PhotoKey } from './photos';

/**
 * Picks imagery for products, categories and articles. Server-only — it reads
 * the photo registry (see photos.ts).
 *
 * Products use their own uploaded images whenever they have them. Only when a
 * product has none do we show a representative photo, chosen by what the
 * product is about (keywords) and then by category, so an Everest trek gets an
 * Everest photo rather than a generic mountain.
 */

export interface ImageSource {
  src: string | StaticImageData;
  alt: string;
}

// Specific subjects before general ones: "Bungee at Bhote Koshi" must hit bungee
// before a location rule, and activities beat places.
const KEYWORD_PHOTOS: Array<[RegExp, PhotoKey[]]> = [
  [/bungee/i, ['bungeeGorge']],
  [/paraglid/i, ['pokharaParagliders', 'paraglidingTandem', 'paraglidingAnnapurna']],
  [/raft|kayak/i, ['raftingGorge', 'raftingAction']],
  [/everest|khumbu|\bebc\b|namche|gokyo|lukla/i, ['everestView', 'gokyoLake', 'namcheBazaar', 'khumbuStupa', 'amaDablamValley']],
  [/annapurna|poon hill|ghorepani|mardi|machapuchare|manang|thorong/i, ['annapurnaGolden', 'machapuchareFlags', 'manangValley', 'annapurnaTrail', 'tilichoLake']],
  [/manaslu|expedition|summit|climb/i, ['climbersRidge', 'climbersSnow', 'snowTrek']],
  [/mustang|jomsom|muktinath|lo manthang/i, ['mustangChorten', 'mustangValley', 'mustangCaves']],
  [/chitwan|bardiya|safari|jungle|rhino/i, ['chitwanRhino', 'chitwanSafari', 'chitwanCanoe', 'oneHornedRhino']],
  [/lumbini|buddha/i, ['lumbiniMayadevi', 'lumbiniPeacePagoda', 'lumbiniMonks']],
  [/bhaktapur|patan|durbar|heritage|newar/i, ['bhaktapurNyatapola', 'bhaktapurSquare', 'patanDurbar', 'bhaktapurNight']],
  [/boudha|swayambhu|stupa|monaster|meditat/i, ['boudhanath', 'swayambhunath', 'prayerWheels']],
  [/nagarkot|dhulikhel|sunrise|panorama/i, ['himalayaPanorama', 'seaOfClouds', 'alpenglow']],
  [/pokhara|phewa|lakeside|begnas/i, ['phewaLake', 'phewaBoats', 'pokharaAerial']],
  [/kathmandu|thamel/i, ['swayambhuNight', 'boudhanath', 'thamelStreet']],
];

const CATEGORY_PHOTOS: Record<string, PhotoKey[]> = {
  HOTEL: ['luxurySuite', 'mountainTeahouse', 'hotelRoomView', 'infinityPool'],
  BUS: ['mountainRoad', 'manangValley'],
  FLIGHT: ['planeWingDawn', 'seaOfClouds'],
  TREKKING: ['annapurnaTrekker', 'khumbuPorters', 'annapurnaTrail', 'muleCaravan'],
  EXPEDITION: ['climbersRidge', 'climbersSnow', 'snowTrek'],
  ADVENTURE: ['raftingAction', 'paraglidingTandem', 'bungeeGorge'],
  SPIRITUAL_CULTURAL: ['boudhanathEyes', 'prayerWheels', 'lumbiniMonks'],
  TOUR_TRAVEL: ['chitwanCanoe', 'phewaBoats', 'bhaktapurSquare'],
  TOUR_PACKAGE: ['phewaLake', 'bhaktapurSquare', 'khumbuStupa'],
};

// For stays and transport the kind of product matters more than the place.
const CATEGORY_FIRST = new Set(['HOTEL', 'FLIGHT', 'BUS']);

/** Small stable hash so each product keeps the same photo across renders. */
function hash(text: string): number {
  let h = 0;
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) | 0;
  return Math.abs(h);
}

function pick(keys: PhotoKey[], seed: string): Photo {
  return photos[keys[hash(seed) % keys.length]];
}

interface ProductLike {
  slug: string;
  title: string;
  location: string;
  category: string;
  images?: string[];
}

/** Representative photo for a product that has no uploaded images. */
export function fallbackPhoto(p: ProductLike): Photo {
  const text = `${p.title} ${p.location} ${p.slug.replace(/-/g, ' ')}`;
  const byCategory = CATEGORY_PHOTOS[p.category];

  if (CATEGORY_FIRST.has(p.category) && byCategory) return pick(byCategory, p.slug);
  for (const [pattern, keys] of KEYWORD_PHOTOS) {
    if (pattern.test(text)) return pick(keys, p.slug);
  }
  return pick(byCategory ?? ['himalayaPanorama'], p.slug);
}

/** The image a product card or hero should show. */
export function productImage(p: ProductLike): ImageSource & { fallback: StaticImageData } {
  const fallback = fallbackPhoto(p);
  const own = p.images?.find((url) => typeof url === 'string' && url.trim());
  return own ? { src: own, alt: p.title, fallback: fallback.src } : { src: fallback.src, alt: fallback.alt, fallback: fallback.src };
}

/** All gallery images for a product, or a single representative photo. */
export function productGallery(p: ProductLike): ImageSource[] {
  const own = (p.images ?? []).filter((url) => typeof url === 'string' && url.trim());
  if (own.length) return own.map((src, i) => ({ src, alt: i === 0 ? p.title : `${p.title} — photo ${i + 1}` }));
  const photo = fallbackPhoto(p);
  return [{ src: photo.src, alt: photo.alt }];
}

/** Hero photo for a category landing view. */
export const CATEGORY_HERO: Record<string, PhotoKey> = {
  TREKKING: 'annapurnaTrail',
  EXPEDITION: 'climbersRidge',
  ADVENTURE: 'pokharaParagliders',
  SPIRITUAL_CULTURAL: 'boudhanath',
  TOUR_TRAVEL: 'chitwanSafari',
  TOUR_PACKAGE: 'phewaLake',
  HOTEL: 'luxurySuite',
  FLIGHT: 'planeWingDawn',
  BUS: 'mountainRoad',
};

/** Tile photo for a category in "explore by experience" grids. */
export const CATEGORY_TILE: Record<string, PhotoKey> = {
  TREKKING: 'annapurnaTrekker',
  EXPEDITION: 'climbersRidge',
  ADVENTURE: 'raftingAction',
  SPIRITUAL_CULTURAL: 'lumbiniMonks',
  TOUR_TRAVEL: 'chitwanSafari',
  TOUR_PACKAGE: 'phewaBoats',
};

/** Cover photos for the built-in journal articles. */
export const BLOG_PHOTOS: Record<string, PhotoKey> = {
  'newari-heritage-culture': 'bhaktapurNight',
  'weekend-in-pokhara': 'pokharaParagliders',
  'bardiya-vs-chitwan-national-park': 'oneHornedRhino',
  'nepal-natural-water-resources': 'tilichoLake',
  'dashain-tihar-autumn-festivals': 'tiharDiyo',
  'lifestyle-high-altitude-sherpas': 'khumbuPorters',
  'ghalegaun-village-tour-gurung': 'mountainTeahouse',
};

export function blogPhoto(slug: string, category?: string | null): Photo {
  const key = BLOG_PHOTOS[slug];
  if (key) return photos[key];
  const byCategory: Record<string, PhotoKey> = {
    Cultural: 'patanDurbar',
    'City Travel': 'thamelStreet',
    'Wildlife and National Parks': 'chitwanRhino',
    'Natural Resources': 'gokyoLake',
    Festivals: 'holiFestival',
    Lifestyle: 'momoPlatter',
    'Village Tour': 'annapurnaTrail',
  };
  return photos[(category && byCategory[category]) || pickKeyFor(slug)];
}

function pickKeyFor(seed: string): PhotoKey {
  const keys: PhotoKey[] = ['rhododendronMachapuchare', 'himalayaPanorama', 'prayerWheels', 'phewaBoats', 'alpenglow'];
  return keys[hash(seed) % keys.length];
}
