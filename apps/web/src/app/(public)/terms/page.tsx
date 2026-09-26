import { legalPage } from '@/lib/legal-page';

export const revalidate = 3600;

const { generateMetadata, Page } = legalPage({
  slug: 'terms',
  path: '/terms',
  title: 'Terms & conditions',
  description: 'The terms that apply when you browse and book treks, tours, flights, hotels and buses through Yatra Nepal.',
  photo: 'prayerWheels',
});

export { generateMetadata };
export default Page;
