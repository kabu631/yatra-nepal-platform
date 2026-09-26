import type { ContactMap } from './api';

/** The iframe src for the contact map: the admin's embed link, or one built from the location (no API key needed). */
export function mapEmbedSrc(map: Pick<ContactMap, 'embedUrl' | 'location' | 'zoom'>): string | null {
  if (map.embedUrl) return map.embedUrl;
  if (!map.location.trim()) return null;
  return `https://www.google.com/maps?q=${encodeURIComponent(map.location.trim())}&z=${map.zoom || 15}&output=embed`;
}

/** Opens Google Maps with directions to the location (phone apps open the Maps app). */
export function directionsHref(location: string): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(location.trim())}`;
}
