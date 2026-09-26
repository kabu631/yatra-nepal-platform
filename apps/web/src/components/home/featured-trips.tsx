import type { ProductCard as ProductCardType } from '@/lib/api';
import ProductCard from '../product-card';
import SectionHeading from '../ui/section-heading';
import Reveal from '../ui/reveal';

export default function FeaturedTrips({ products }: { products: ProductCardType[] }) {
  if (products.length === 0) return null;
  return (
    <section className="bg-white py-20 lg:py-28">
      <div className="container-x">
        <SectionHeading
          eyebrow="Departing soon"
          title={<>Hand-picked <span className="serif-accent text-brand-500">departures</span></>}
          description="Small groups, seasoned guides and dates you can book today."
          action={{ href: '/catalog', label: 'See every trip' }}
        />
        <div className="mt-12 grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
          {products.map((product, i) => (
            <Reveal key={product.id} delay={i * 90}>
              <ProductCard product={product} sizes="(min-width: 1280px) 25vw, (min-width: 640px) 50vw, 100vw" />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
