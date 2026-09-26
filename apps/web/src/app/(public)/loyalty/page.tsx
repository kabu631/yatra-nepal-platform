import type { Metadata } from 'next';
import Link from 'next/link';
import { photos } from '@/lib/photos';
import { pageMetadata } from '@/lib/seo';
import PageHero from '@/components/ui/page-hero';
import LoyaltyBalance from './loyalty-balance';
import Reveal from '@/components/ui/reveal';

export const metadata: Metadata = pageMetadata({
  title: 'Loyalty rewards',
  description: 'Earn points on every completed trip and spend them on your next Nepal adventure — every point is worth NPR 1 at checkout.',
  path: '/loyalty',
});

// Mirrors the API: LOYALTY_POINTS_PER_BOOKING (bookings.service) and PAISA_PER_POINT (loyalty.service).
const POINTS_PER_TRIP = 10;

const STEPS = [
  { title: 'Book and travel', body: 'Book any trip, stay or transfer with your account. Points are added when the trip is completed.' },
  { title: `Earn ${POINTS_PER_TRIP} points per trip`, body: 'Every completed booking adds points to your balance — including trips booked together.' },
  { title: 'Spend at checkout', body: 'Each point is worth NPR 1. Apply some or all of your balance to your next booking in one tap.' },
];

export default function LoyaltyPage() {
  return (
    <>
      <PageHero
        eyebrow="Loyalty rewards"
        title={<>Every trip takes you <span className="serif-accent text-brand-400">further</span></>}
        description="Earn points on the trips you love and spend them on the next one. No fees, no forms — just travel."
        image={photos.everestGolden}
        breadcrumbs={[{ name: 'Loyalty', href: '/loyalty' }]}
      />

      <section className="container-x grid gap-12 py-16 lg:grid-cols-[1.2fr_1fr] lg:gap-16 lg:py-24">
        <div>
          <p className="eyebrow">How it works</p>
          <h2 className="mt-4 text-3xl font-extrabold text-navy-800 sm:text-4xl">Simple, and yours from day one</h2>
          <ol className="mt-10 space-y-8">
            {STEPS.map((s, i) => (
              <Reveal as="li" key={s.title} className="flex gap-5" delay={i * 90}>
                <span className="font-display text-3xl italic leading-none text-brand-500">0{i + 1}</span>
                <div>
                  <h3 className="text-lg font-extrabold text-navy-800">{s.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-navy-800/65">{s.body}</p>
                </div>
              </Reveal>
            ))}
          </ol>
          <p className="mt-10 border-l-2 border-sand-300 pl-4 text-xs leading-relaxed text-navy-800/55">
            Points are credited once a booking is marked completed and can be redeemed on NPR bookings at checkout. Points
            have no cash value and can&apos;t be transferred.
          </p>
          <Link href="/catalog" className="btn btn-primary mt-8">Find your next trip</Link>
        </div>
        <div className="lg:sticky lg:top-28 lg:self-start">
          <LoyaltyBalance />
        </div>
      </section>
    </>
  );
}
