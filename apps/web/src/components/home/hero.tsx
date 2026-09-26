import { photos } from '@/lib/photos';
import { heroImage } from '@/lib/hero-images';
import HeroClient, { type HeroSlide } from './hero-client';

/**
 * Builds the hero's photography on the server (the photo registry never ships
 * to the browser). The Tours tab rotates through curated shots, including the
 * admin-uploaded Tours image; other tabs show their admin image when present.
 */
export default async function Hero() {
  const [adminTours, flights, hotels, buses] = await Promise.all([
    heroImage('tours'),
    heroImage('flights'),
    heroImage('hotels'),
    heroImage('buses'),
  ]);
  const uploaded = { flights, hotels, buses };

  const slides: HeroSlide[] = [
    { src: photos.annapurnaSunset.src, alt: photos.annapurnaSunset.alt, caption: 'Annapurna South at dusk · Annapurna region' },
    ...(adminTours ? [{ src: adminTours, alt: 'Himalayan trekking', caption: 'Prayer flags on the Himalayan trail' }] : []),
    { src: photos.amaDablamClouds.src, alt: photos.amaDablamClouds.alt, caption: 'Ama Dablam · Everest region' },
    { src: photos.phewaLake.src, alt: photos.phewaLake.alt, caption: 'Phewa Lake · Pokhara' },
    { src: photos.boudhanath.src, alt: photos.boudhanath.alt, caption: 'Boudhanath Stupa · Kathmandu' },
  ];

  const tab = (slot: 'flights' | 'hotels' | 'buses', fallback: keyof typeof photos, caption: string): HeroSlide => {
    const src = uploaded[slot];
    return src ? { src, alt: caption, caption } : { src: photos[fallback].src, alt: photos[fallback].alt, caption };
  };

  return (
    <HeroClient
      slides={slides}
      tabImages={{
        flights: tab('flights', 'planeWingDawn', 'Flying over the Himalaya'),
        hotels: tab('hotels', 'luxurySuite', 'Rooms with a view'),
        buses: tab('buses', 'mountainRoad', 'On the road through the hills'),
      }}
    />
  );
}
