import Image, { type StaticImageData } from 'next/image';
import esewa from '@/assets/payments/esewa.png';
import esewaDark from '@/assets/payments/esewa-dark.png';
import khalti from '@/assets/payments/khalti.png';
import connectips from '@/assets/payments/connectips.png';
import connectipsDark from '@/assets/payments/connectips-dark.png';
import visa from '@/assets/payments/visa.png';
import visaDark from '@/assets/payments/visa-dark.png';
import mastercard from '@/assets/payments/mastercard.png';

/**
 * Official payment brand marks (sources: esewa.com.np, khalti.com, nchl.com.np,
 * Visa and Mastercard brand assets). `dark` is the reversed version for dark
 * backgrounds: dark lettering turned white, brand colours kept, no background.
 * Heights are tuned per mark so they look the same size side by side.
 */
export const PAYMENT_LOGOS = {
  eSewa: { src: esewa, dark: esewaDark, height: 'h-5', darkHeight: 'h-4' },
  Khalti: { src: khalti, dark: khalti, height: 'h-5', darkHeight: 'h-4' },
  ConnectIPS: { src: connectips, dark: connectipsDark, height: 'h-7', darkHeight: 'h-6' },
  Visa: { src: visa, dark: visaDark, height: 'h-4', darkHeight: 'h-3' },
  Mastercard: { src: mastercard, dark: mastercard, height: 'h-6', darkHeight: 'h-5' },
} satisfies Record<string, { src: StaticImageData; dark: StaticImageData; height: string; darkHeight: string }>;

export type PaymentBrand = keyof typeof PAYMENT_LOGOS;

/**
 * One brand mark. "onDark" is the bare reversed logo (footer); "compact" puts the
 * original on a white tile with a hairline border and fills the space it's given.
 */
export function PaymentLogo({ brand, size = 'onDark' }: { brand: PaymentBrand; size?: 'onDark' | 'compact' }) {
  const logo = PAYMENT_LOGOS[brand];
  if (size === 'onDark') {
    return (
      <span className="inline-flex h-6 items-center">
        <Image src={logo.dark} alt={brand} sizes="96px" className={`${logo.darkHeight} w-auto`} />
      </span>
    );
  }
  return (
    <span className="inline-flex h-9 w-full items-center justify-center border border-sand-200 bg-white px-2">
      <Image src={logo.src} alt={brand} sizes="96px" className={`${logo.height} w-auto max-w-full object-contain`} />
    </span>
  );
}
