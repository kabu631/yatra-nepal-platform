import type { Metadata } from 'next';
import { cmsApi } from './api';
import { photos, type PhotoKey } from './photos';
import { pageMetadata } from './seo';
import { sanitizeRichText } from './sanitize-rich-text';
import ContentPage from '@/components/content-page';

/**
 * Builds a CMS-backed policy page (terms, privacy, refunds, cookies): metadata
 * plus the page component. Content is edited in Admin → Pages.
 */
export function legalPage(opts: { slug: string; path: string; title: string; description: string; photo: PhotoKey }) {
  async function generateMetadata(): Promise<Metadata> {
    return pageMetadata({ title: opts.title, description: opts.description, path: opts.path });
  }

  async function Page() {
    const page = await cmsApi.getBySlug(opts.slug);
    return (
      <ContentPage eyebrow="Policies" title={page?.title ?? opts.title} path={opts.path} image={photos[opts.photo]} updated={page?.updatedAt}>
        {page ? (
          <div className="cms-content" dangerouslySetInnerHTML={{ __html: sanitizeRichText(page.content) }} />
        ) : (
          <p className="text-navy-800/60">
            This page is being updated. For any questions in the meantime, please contact our team.
          </p>
        )}
      </ContentPage>
    );
  }

  return { generateMetadata, Page };
}
