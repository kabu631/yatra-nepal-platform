'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { cmsAdminApi, ApiError, type CmsPage } from '@/lib/api';
import RichTextField from '@/components/admin/rich-text-field';
import { AdminPageHeader, Alert, Field, Icon, LoadingBlock, Panel } from '@/components/admin/ui';
import ContactMapSettings from '@/components/admin/contact-map-settings';
import FieldError from '@/components/ui/field-error';
import { requiredText } from '@/lib/validation';
import { useValidation } from '@/lib/use-validation';

const TIPS: Record<string, string> = {
  faq: 'Write each question as a heading (H2 or H3) followed by its answer — the FAQ page turns them into an accordion and adds FAQ rich results for Google.',
  contact: 'A short welcome shown above the contact cards. Phone, email and address come from the site settings; set your office location in the map panel below.',
  gallery: 'A short introduction shown above the photo grid.',
};

export default function EditCmsPage() {
  const { token } = useAuth();
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const [page, setPage] = useState<CmsPage | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [isPublished, setIsPublished] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const v = useValidation<'title' | 'content'>();

  useEffect(() => {
    if (!token || !id) return;
    cmsAdminApi
      .getById(id, token)
      .then((p) => {
        setPage(p);
        setTitle(p.title);
        setContent(p.content);
        setIsPublished(p.isPublished);
      })
      .catch((e) => setError(e instanceof ApiError ? e.message : 'Could not load this page.'));
  }, [id, token]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!token || !page) return;
    const text = content.replace(/<[^>]+>/g, ' ').trim();
    const valid = v.check({
      title: requiredText(title, 'a page title', { min: 2, max: 200 }),
      content:
        isPublished && !text
          ? 'Add some content, or switch the page to hidden.'
          : content.length > 200_000
            ? 'The page is too long.'
            : undefined,
    });
    if (!valid) return;
    setSaving(true);
    setError('');
    try {
      await cmsAdminApi.update(page.id, { title: title.trim(), content, isPublished }, token);
      router.push('/admin/cms');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Saving failed.');
      setSaving(false);
    }
  }

  if (!page) return error ? <Alert>{error}</Alert> : <LoadingBlock label="Loading page" />;

  return (
    <form ref={v.formRef} onSubmit={submit} noValidate>
      <AdminPageHeader
        eyebrow="Pages"
        title={page.title}
        description={`/${page.slug}`}
        actions={
          <>
            <a href={`/${page.slug}`} target="_blank" rel="noreferrer" className="btn btn-light btn-sm">
              View <Icon name="external" className="h-4 w-4" />
            </a>
            <Link href="/admin/cms" className="btn btn-light btn-sm">
              Cancel
            </Link>
            <button type="submit" disabled={saving} className="btn btn-primary btn-sm">
              {saving ? 'Saving…' : 'Save changes'}
            </button>
          </>
        }
      />

      {error && (
        <div className="mb-5">
          <Alert>{error}</Alert>
        </div>
      )}

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-5">
          <Field label="Page title" htmlFor="cms-title" required error={v.errors.title}>
            <input id="cms-title" required maxLength={200} value={title} onChange={(e) => { setTitle(e.target.value); v.clear('title'); }} className="field text-base" {...v.invalid('title', 'cms-title')} />
          </Field>
          <div>
            <RichTextField id="cms-content" value={content} onChange={(next) => { setContent(next); v.clear('content'); }} rows={26} />
            <FieldError id="cms-content" message={v.errors.content} />
          </div>
        </div>
        {/* The contact page sidebar also holds the map editor, too tall to stay pinned. */}
        <div className={`space-y-5 ${page.slug === 'contact' ? '' : 'xl:sticky xl:top-24'}`}>
          <Panel title="Visibility">
            <label className="flex cursor-pointer items-center justify-between gap-3">
              <span>
                <span className="block text-sm font-bold text-navy-800">{isPublished ? 'Published' : 'Hidden'}</span>
                <span className="text-xs text-navy-800/50">{isPublished ? 'Visitors see this text' : 'Visitors see a short placeholder instead'}</span>
              </span>
              <input type="checkbox" checked={isPublished} onChange={(e) => { setIsPublished(e.target.checked); v.clear('content'); }} className="h-5 w-5 accent-brand-500" />
            </label>
          </Panel>
          {TIPS[page.slug] && (
            <Panel title="Tip">
              <p className="text-sm leading-relaxed text-navy-800/65">{TIPS[page.slug]}</p>
            </Panel>
          )}
          {page.slug === 'contact' && <ContactMapSettings />}
        </div>
      </div>
    </form>
  );
}
