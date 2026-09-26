import { legalPage } from '@/lib/legal-page';

export const revalidate = 3600;

const { generateMetadata, Page } = legalPage({
  slug: 'cookie-policy',
  path: '/cookie-policy',
  title: 'Cookie policy',
  description: 'Which cookies Yatra Nepal uses, why, and how to control them.',
  photo: 'khumbuStupa',
});

export { generateMetadata };
export default Page;
