import { legalPage } from '@/lib/legal-page';

export const revalidate = 3600;

const { generateMetadata, Page } = legalPage({
  slug: 'privacy',
  path: '/privacy',
  title: 'Privacy policy',
  description: 'How Yatra Nepal collects, uses and protects your personal information when you book with us.',
  photo: 'swayambhuNight',
});

export { generateMetadata };
export default Page;
