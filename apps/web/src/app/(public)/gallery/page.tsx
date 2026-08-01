import type { Metadata } from 'next';
import { cmsApi } from '@/lib/api';
import CmsPageContent from '@/components/cms-page';
import GalleryGrid from './gallery-grid';

export const metadata: Metadata = { title: 'Gallery â€” Yatra Nepal' };

export default async function GalleryPage() {
  const page = await cmsApi.getBySlug('gallery').catch(() => null);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
      <div className="text-center max-w-2xl mx-auto mb-10">
        <span className="text-xs font-bold uppercase tracking-wider text-[#FF5B00]">Visual Journey</span>
        <h1 className="text-4xl font-extrabold text-gray-900 mt-2 mb-4">
          {page?.title ?? 'Nepal Gallery'}
        </h1>
        {page && (
          <div className="text-gray-600 text-sm text-left max-w-xl mx-auto">
            <CmsPageContent page={page} />
          </div>
        )}
        {!page && (
          <p className="text-gray-600 text-sm">
            Immerse yourself in the spectacular landscapes, ancient heritage sites, and wild environments of Nepal.
          </p>
        )}
      </div>

      <GalleryGrid />
    </div>
  );
}
