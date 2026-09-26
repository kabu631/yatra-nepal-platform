/**
 * Business details used across the site, in metadata and in structured data.
 *
 * BEFORE LAUNCH: set the NEXT_PUBLIC_CONTACT_* variables (or edit the defaults
 * below) to your real phone, email and address. Optional channels such as
 * WhatsApp and social profiles are only shown when they are filled in.
 */

const env = (value: string | undefined, fallback: string) => (value && value.trim() ? value.trim() : fallback);

const phone = env(process.env.NEXT_PUBLIC_CONTACT_PHONE, '+977 1 4567890');
const whatsapp = env(process.env.NEXT_PUBLIC_CONTACT_WHATSAPP, '');

export const site = {
  name: 'Yatra Nepal',
  legalName: 'Yatra Nepal Marketplace Pvt. Ltd.',
  tagline: 'Treks, tours & travel across Nepal',
  description:
    'Book verified treks, expeditions, cultural tours, flights, hotels and buses across Nepal — run by trusted local operators, with fair dual pricing and secure payments.',
  url: env(process.env.NEXT_PUBLIC_SITE_URL, 'https://yatranepal.com').replace(/\/$/, ''),
  contact: {
    phone,
    phoneHref: `tel:${phone.replace(/[^\d+]/g, '')}`,
    email: env(process.env.NEXT_PUBLIC_CONTACT_EMAIL, 'support@yatranepal.com'),
    whatsapp,
    whatsappHref: whatsapp ? `https://wa.me/${whatsapp.replace(/\D/g, '')}` : '',
    hours: 'Every day, 6 AM – 10 PM (Nepal time)',
    address: {
      street: env(process.env.NEXT_PUBLIC_CONTACT_STREET, 'Thamel'),
      city: 'Kathmandu',
      postalCode: '44600',
      region: 'Bagmati',
      country: 'NP',
      countryName: 'Nepal',
    },
  },
  /** Profile URLs; empty entries are hidden. */
  social: {
    facebook: env(process.env.NEXT_PUBLIC_SOCIAL_FACEBOOK, ''),
    instagram: env(process.env.NEXT_PUBLIC_SOCIAL_INSTAGRAM, ''),
    youtube: env(process.env.NEXT_PUBLIC_SOCIAL_YOUTUBE, ''),
    tiktok: env(process.env.NEXT_PUBLIC_SOCIAL_TIKTOK, ''),
  },
  paymentMethods: ['eSewa', 'Khalti', 'ConnectIPS', 'Visa', 'Mastercard'],
} as const;

export function absoluteUrl(path = '/'): string {
  return `${site.url}${path.startsWith('/') ? path : `/${path}`}`;
}
