import Link from 'next/link';
import { Fragment } from 'react';
import type { PopularBundle } from '@/lib/api';
import { bundleReasonLabel, bundleTotal } from '@/lib/bundles';
import { categoryInfo } from '@/lib/categories';
import { fromPrice } from '@/lib/format';
import { productImage } from '@/lib/imagery';
import SmartImage from '../ui/smart-image';
import Price from '../ui/price';
import SectionHeading from '../ui/section-heading';
import Reveal from '../ui/reveal';

function Plus() {
  return (
    <span className="flex h-10 w-10 shrink-0 items-center justify-center self-center bg-brand-500 text-xl font-light text-white shadow-glow" aria-hidden="true">
      +
    </span>
  );
}

/**
 * Ready-made "frequently booked together" combos: an anchor trip plus the add-ons
 * that pair with it. "Book this combo" opens the anchor with the add-ons ticked,
 * and checkout books everything in one payment.
 */
export default function TripCombos({ bundles }: { bundles: PopularBundle[] }) {
  if (bundles.length === 0) return null;

  return (
    <section className="relative overflow-hidden bg-navy-950 py-20 text-white lg:py-28">
      <div aria-hidden="true" className="pointer-events-none absolute -right-40 -top-40 h-[32rem] w-[32rem] rotate-45 border border-white/5" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 h-[32rem] w-[32rem] rotate-45 border border-brand-500/10" />

      <div className="container-x relative">
        <SectionHeading
          tone="light"
          eyebrow="Better together"
          title={<>Trip combos, <span className="serif-accent text-brand-400">one checkout</span></>}
          description="Fly in, stay the night, add the adventure. Pairings built from where travellers go next — book them together and pay once."
        />

        <div className="mt-12 space-y-6">
          {bundles.map((bundle, bi) => {
            const [anchor, ...extras] = bundle.items;
            const total = bundleTotal(bundle.items);
            const href = `/catalog/${anchor.slug}?with=${extras.map((e) => e.id).join(',')}#bundle`;

            return (
              <Reveal
                as="article"
                key={anchor.id}
                className="grid gap-6 border border-white/10 bg-white/[0.03] p-5 backdrop-blur-sm sm:p-6 lg:grid-cols-[1fr_17rem] lg:items-center lg:gap-10 lg:p-8"
                delay={bi * 120}
              >
                <div>
                  <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-brand-400">
                    {bundle.area} combo · {bundle.items.length} experiences
                  </p>
                  <div className="mt-5 flex flex-col gap-4 md:flex-row md:items-stretch">
                    {bundle.items.map((item, i) => {
                      const image = productImage(item);
                      const price = fromPrice(item);
                      const reason = i === 0 ? categoryInfo(item.category).label : bundleReasonLabel(item.bundleReason, item.bundleArea);
                      return (
                        <Fragment key={item.id}>
                          {i > 0 && <Plus />}
                          <Link href={`/catalog/${item.slug}`} className="zoom-parent group flex flex-1 gap-4 md:flex-col md:gap-0">
                            <div className="relative aspect-square w-24 shrink-0 overflow-hidden bg-navy-800 md:aspect-[4/3] md:w-full">
                              <SmartImage
                                src={image.src}
                                fallback={image.fallback}
                                alt={image.alt}
                                fill
                                sizes="(min-width: 768px) 22vw, 96px"
                                className="zoom-img object-cover"
                              />
                            </div>
                            <div className="min-w-0 md:pt-4">
                              <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-white/50">{reason}</p>
                              <h3 className="mt-1 line-clamp-2 text-base font-extrabold leading-snug group-hover:text-brand-400">
                                {item.title}
                              </h3>
                              <p className="mt-1 text-sm font-bold text-white/75">
                                <Price local={price.local} localCurrency={price.localCurrency} foreign={price.foreign} />
                              </p>
                            </div>
                          </Link>
                        </Fragment>
                      );
                    })}
                  </div>
                </div>

                <div className="border-t border-white/10 pt-6 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0">
                  <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-white/50">Together from</p>
                  {total.local !== null ? (
                    <p className="mt-1 text-3xl font-extrabold tracking-tight">
                      <Price local={total.local} localCurrency={total.localCurrency} foreign={total.foreign} />
                    </p>
                  ) : (
                    <p className="mt-1 text-lg font-bold">Priced per item</p>
                  )}
                  <p className="mt-1 text-xs text-white/50">per person · one checkout, one payment</p>
                  <Link href={href} className="btn btn-primary mt-6 w-full">
                    Book this combo
                    <svg className="arrow h-4 w-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                      <path d="M4 10h12m-5-5l5 5-5 5" />
                    </svg>
                  </Link>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
