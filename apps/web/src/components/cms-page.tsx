import type { CmsPage } from '@/lib/api';
import { sanitizeRichText } from '@/lib/sanitize-rich-text';

export default function CmsPageContent({ page }: { page: CmsPage }) {
  return (
    <div
      className="cms-content"
      dangerouslySetInnerHTML={{ __html: sanitizeRichText(page.content) }}
    />
  );
}
