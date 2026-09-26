'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { cmsAdminApi, ApiError, type CmsPage } from '@/lib/api';
import { formatDate } from '@/lib/format';
import { AdminPageHeader, Alert, Badge, Icon, LoadingBlock, Panel } from '@/components/admin/ui';

const SITE_PAGES = [
  {
    group: 'Main pages',
    pages: [
      { slug: 'about', title: 'About us', href: '/about', note: 'Your story, team and values' },
      { slug: 'gallery', title: 'Gallery', href: '/gallery', note: 'Intro text above the photo grid' },
      { slug: 'contact', title: 'Contact', href: '/contact', note: 'Office address, phone and hours' },
    ],
  },
  {
    group: 'Help',
    pages: [{ slug: 'faq', title: 'FAQ', href: '/faq', note: 'Questions become an accordion automatically' }],
  },
  {
    group: 'Legal & policies',
    pages: [
      { slug: 'terms', title: 'Terms & conditions', href: '/terms', note: 'Booking terms' },
      { slug: 'privacy', title: 'Privacy policy', href: '/privacy', note: 'How you handle personal data' },
      { slug: 'refund-policy', title: 'Refund & cancellation', href: '/refund-policy', note: 'Cancellation windows and fees' },
      { slug: 'cookie-policy', title: 'Cookie policy', href: '/cookie-policy', note: 'Matches the cookie banner' },
    ],
  },
];

const ALL_SLUGS = SITE_PAGES.flatMap((g) => g.pages.map((p) => p.slug));

export default function AdminCmsPage() {
  const { token } = useAuth();
  const [pages, setPages] = useState<Record<string, CmsPage>>({});
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(() => {
    if (!token) return;
    setLoading(true);
    cmsAdminApi
      .list(token)
      .then((all) => setPages(Object.fromEntries(all.map((p) => [p.slug, p]))))
      .catch((e) => setError(e instanceof ApiError ? e.message : 'Could not load pages.'))
      .finally(() => setLoading(false));
  }, [token]);

  useEffect(() => load(), [load]);

  async function createMissing() {
    if (!token) return;
    setSeeding(true);
    setError('');
    try {
      await cmsAdminApi.seedDefaults(token);
      setNotice('Missing pages were created with starter text — existing pages were left untouched.');
      load();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not create the missing pages.');
    } finally {
      setSeeding(false);
    }
  }

  async function toggle(page: CmsPage) {
    if (!token) return;
    try {
      const updated = await cmsAdminApi.update(page.id, { isPublished: !page.isPublished }, token);
      setPages((m) => ({ ...m, [updated.slug]: updated }));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not update that page.');
    }
  }

  const missing = ALL_SLUGS.filter((s) => !pages[s]);

  return (
    <div>
      <AdminPageHeader
        eyebrow="Content"
        title="Pages"
        description="Edit the text on your information pages. Changes go live as soon as you save."
        actions={
          missing.length > 0 && (
            <button type="button" onClick={createMissing} disabled={seeding} className="btn btn-primary btn-sm">
              {seeding ? 'Creating…' : `Create ${missing.length} missing page${missing.length > 1 ? 's' : ''}`}
            </button>
          )
        }
      />

      {(error || notice) && <div className="mb-5">{error ? <Alert>{error}</Alert> : <Alert tone="success">{notice}</Alert>}</div>}

      {loading ? (
        <LoadingBlock label="Loading pages" />
      ) : (
        <div className="space-y-6">
          {SITE_PAGES.map((group) => (
            <Panel key={group.group} title={group.group} bodyClassName="">
              <ul className="divide-y divide-sand-100">
                {group.pages.map((def) => {
                  const page = pages[def.slug];
                  return (
                    <li key={def.slug} className="flex flex-wrap items-center gap-4 px-5 py-4 sm:px-6">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center bg-navy-50 text-navy-700">
                        <Icon name="pages" className="h-5 w-5" />
                      </span>
                      <div className="min-w-[12rem] flex-1">
                        <p className="font-bold text-navy-800">{def.title}</p>
                        <p className="text-xs text-navy-800/50">
                          {def.href} · {def.note}
                        </p>
                      </div>
                      {page ? (
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="hidden text-xs text-navy-800/40 md:inline">Updated {formatDate(page.updatedAt)}</span>
                          <button type="button" onClick={() => toggle(page)} title={page.isPublished ? 'Click to hide' : 'Click to publish'}>
                            <Badge tone={page.isPublished ? 'success' : 'warning'}>{page.isPublished ? 'Published' : 'Draft'}</Badge>
                          </button>
                          <Link href={`/admin/cms/${page.id}/edit`} className="btn btn-dark btn-sm !px-3 !py-2">
                            Edit
                          </Link>
                          <a
                            href={def.href}
                            target="_blank"
                            rel="noreferrer"
                            className="flex h-9 w-9 items-center justify-center text-navy-800/50 hover:bg-sand-100 hover:text-navy-800"
                            aria-label={`View ${def.title}`}
                            title="View on the website"
                          >
                            <Icon name="external" className="h-4 w-4" />
                          </a>
                        </div>
                      ) : (
                        <Badge tone="neutral">Not created</Badge>
                      )}
                    </li>
                  );
                })}
              </ul>
            </Panel>
          ))}
        </div>
      )}
    </div>
  );
}
