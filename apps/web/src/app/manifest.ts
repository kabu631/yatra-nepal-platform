import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Yatra Nepal — Explore & Book Luxury Nepal Tours',
    short_name: 'YatraNepal',
    description: 'Discover and book premium tours, treks, flights, hotels, and expeditions in Nepal with 100% verified local operators.',
    start_url: '/',
    display: 'standalone',
    background_color: '#19284D',
    theme_color: '#19284D',
    orientation: 'portrait-primary',
    icons: [
      {
        src: '/icons/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/maskable-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}
