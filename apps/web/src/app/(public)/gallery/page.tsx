import type { Metadata } from 'next';
import { photos, type PhotoKey } from '@/lib/photos';
import { pageMetadata } from '@/lib/seo';
import PageHero from '@/components/ui/page-hero';
import GalleryGrid, { type GalleryPhoto } from './gallery-grid';

export const metadata: Metadata = pageMetadata({
  title: 'Nepal photo gallery',
  description: 'Himalayan peaks, living temples, jungle wildlife and lakeside valleys — a visual journey through Nepal.',
  path: '/gallery',
});

const SECTIONS: Record<string, PhotoKey[]> = {
  Mountains: ['annapurnaSunset', 'amaDablam', 'gokyoLake', 'alpenglow', 'everestGolden', 'himalayanYak', 'tilichoLake', 'seaOfClouds', 'khumbuStupa'],
  Culture: ['boudhanath', 'bhaktapurNight', 'patanDurbar', 'prayerWheels', 'lumbiniMonks', 'holiFestival', 'swayambhuNight', 'thamelNight', 'tiharDiyo'],
  Wildlife: ['chitwanRhino', 'oneHornedRhino', 'chitwanCanoe', 'chitwanSafari'],
  'Lakes & valleys': ['phewaBoats', 'pokharaAerial', 'mustangValley', 'manangValley', 'rhododendronMachapuchare', 'mustangCaves'],
  Adventure: ['pokharaParagliders', 'raftingGorge', 'bungeeGorge', 'climbersSnow', 'snowTrek', 'muleCaravan'],
};

export default function GalleryPage() {
  const items: GalleryPhoto[] = Object.entries(SECTIONS).flatMap(([category, keys]) =>
    keys.map((key) => ({ src: photos[key].src, alt: photos[key].alt, credit: photos[key].credit, category })),
  );

  return (
    <>
      <PageHero
        eyebrow="Gallery"
        title={<>Nepal through the <span className="serif-accent text-brand-400">lens</span></>}
        description="Snow peaks at dawn, butter lamps at dusk, rhinos in the tall grass — a glimpse of what's waiting."
        image={photos.alpenglow}
        breadcrumbs={[{ name: 'Gallery', href: '/gallery' }]}
      />
      <section className="container-x py-12 lg:py-16" aria-label="Photos">
        <GalleryGrid items={items} categories={Object.keys(SECTIONS)} />
      </section>
    </>
  );
}
