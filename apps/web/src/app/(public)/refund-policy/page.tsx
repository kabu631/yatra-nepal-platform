import type { Metadata } from 'next';
import { cmsApi } from '@/lib/api';
import CmsPageContent from '@/components/cms-page';
import CompanySidebar from '@/components/company-sidebar';

export const metadata: Metadata = { title: 'Refund & Cancellation Policy — Yatra Nepal' };

export default async function RefundPolicyPage() {
  const page = await cmsApi.getBySlug('refund-policy').catch(() => null);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
      <div className="flex flex-col lg:flex-row gap-10">

        <CompanySidebar activePath="/refund-policy" />

        <div className="flex-1 min-w-0">
          <div className="mb-8">
            <h1 className="text-3xl font-extrabold text-gray-900 mb-2">
              {page?.title ?? 'Refund & Cancellation Policy'}
            </h1>
            {page ? (
              <p className="text-sm text-gray-400">
                Last updated: {new Date(page.updatedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}
              </p>
            ) : (
              <p className="text-sm text-gray-400">Last updated: June 2026</p>
            )}
          </div>
          {page ? (
            <CmsPageContent page={page} />
          ) : (
            <p className="text-gray-500 text-sm">Content coming soon. Please check back later.</p>
          )}
        </div>

      </div>
    </div>
  );
}
