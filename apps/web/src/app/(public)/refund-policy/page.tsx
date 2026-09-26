import { legalPage } from '@/lib/legal-page';

export const revalidate = 3600;

const { generateMetadata, Page } = legalPage({
  slug: 'refund-policy',
  path: '/refund-policy',
  title: 'Cancellations & refunds',
  description: 'How cancellations, changes and refunds work for bookings made through Yatra Nepal.',
  photo: 'seaOfClouds',
});

export { generateMetadata };
export default Page;
