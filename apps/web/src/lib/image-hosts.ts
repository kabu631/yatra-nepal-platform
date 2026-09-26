/**
 * Hosts whose images the Next.js optimizer may fetch. Shared by next.config.ts
 * (remotePatterns) and SmartImage, so they can never disagree. Keep this file
 * free of path aliases — next.config imports it directly.
 *
 * Add hosts with NEXT_PUBLIC_IMAGE_HOSTS=cdn.example.com,images.example.org
 */
const apiUrl = new URL(process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000');

export const IMAGE_HOSTS: Array<{ protocol: 'http' | 'https'; hostname: string; port: string }> = [
  { protocol: apiUrl.protocol === 'http:' ? 'http' : 'https', hostname: apiUrl.hostname, port: apiUrl.port },
  { protocol: 'https', hostname: 'images.unsplash.com', port: '' },
  ...(process.env.NEXT_PUBLIC_IMAGE_HOSTS ?? '')
    .split(',')
    .map((host) => host.trim())
    .filter(Boolean)
    .map((host) => ({ protocol: 'https' as const, hostname: host, port: '' })),
];

/** True when next/image can optimize this URL (local path or an allow-listed host). */
export function canOptimizeImage(src: string): boolean {
  if (src.startsWith('/') && !src.startsWith('//')) return true;
  try {
    const url = new URL(src);
    return IMAGE_HOSTS.some(
      (h) => url.hostname === h.hostname && url.protocol === `${h.protocol}:` && url.port === h.port,
    );
  } catch {
    return false;
  }
}
