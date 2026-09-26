'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { ApiError, type BlogPost } from '@/lib/api';
import ImageManager from './image-manager';
import RichTextField from './rich-text-field';
import { AdminPageHeader, Alert, Field, Panel } from './ui';
import FieldError from '../ui/field-error';
import { optionalText, requiredText } from '@/lib/validation';
import { useValidation } from '@/lib/use-validation';

const CATEGORIES = ['Travel Guide', 'Trekking Tips', 'Destination', 'Culture', 'Food', 'Adventure', 'News'];

export interface BlogPayload {
  title: string;
  slug: string;
  excerpt?: string;
  content: string;
  featuredImage?: string;
  category?: string;
  tags: string[];
  isPublished: boolean;
}

const slugify = (v: string) =>
  v.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 120);

export default function BlogEditor({ post, onSave }: { post?: BlogPost; onSave: (payload: BlogPayload) => Promise<unknown> }) {
  const { token } = useAuth();
  const router = useRouter();
  const [title, setTitle] = useState(post?.title ?? '');
  const [slug, setSlug] = useState(post?.slug ?? '');
  const [slugTouched, setSlugTouched] = useState(!!post);
  const [excerpt, setExcerpt] = useState(post?.excerpt ?? '');
  const [content, setContent] = useState(post?.content ?? '');
  const [images, setImages] = useState<string[]>(post?.featuredImage ? [post.featuredImage] : []);
  const [category, setCategory] = useState(post?.category ?? '');
  const [tags, setTags] = useState((post?.tags ?? []).join(', '));
  const [isPublished, setIsPublished] = useState(post?.isPublished ?? false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const v = useValidation<'title' | 'content' | 'excerpt' | 'tags' | 'slug'>();

  async function submit(e: FormEvent, publish?: boolean) {
    e.preventDefault();
    const tagList = tags.split(',').map((t) => t.trim()).filter(Boolean);
    const text = content.replace(/<[^>]+>/g, ' ').trim();
    const valid = v.check({
      title: requiredText(title, 'a title', { min: 3, max: 200 }),
      content: text.length < 20 ? 'The post needs at least a few sentences of content.' : content.length > 200_000 ? 'The post is too long.' : undefined,
      excerpt: optionalText(excerpt, 'the summary', 300),
      tags:
        tagList.length > 10
          ? 'Use 10 tags or fewer.'
          : tagList.some((t) => t.length > 30)
            ? 'Each tag must be 30 characters or fewer.'
            : undefined,
      slug: !slug
        ? 'Add a web address for the post.'
        : slug.length > 120
          ? 'The web address must be 120 characters or fewer.'
          : /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)
            ? undefined
            : 'Use lowercase letters, numbers and single hyphens.',
    });
    if (!valid) return;
    setSaving(true);
    setError('');
    try {
      await onSave({
        title: title.trim(),
        slug,
        excerpt: excerpt.trim() || undefined,
        content,
        featuredImage: images[0],
        category: category || undefined,
        tags: tagList,
        isPublished: publish ?? isPublished,
      });
      router.push('/admin/blog');
    } catch (err) {
      setError(err instanceof ApiError || err instanceof Error ? err.message : 'Saving failed.');
      setSaving(false);
    }
  }

  const words = content.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;

  return (
    <form ref={v.formRef} noValidate onSubmit={(e) => submit(e)}>
      <AdminPageHeader
        eyebrow="Journal"
        title={post ? 'Edit post' : 'New post'}
        description={post ? `/blog/${post.slug}` : 'Write a guide, a trip report or news for travellers.'}
        actions={
          <>
            <Link href="/admin/blog" className="btn btn-light btn-sm">
              Cancel
            </Link>
            {!isPublished && (
              <button type="button" disabled={saving} onClick={(e) => submit(e, true)} className="btn btn-dark btn-sm">
                Publish now
              </button>
            )}
            <button type="submit" disabled={saving} className="btn btn-primary btn-sm">
              {saving ? 'Saving…' : post ? 'Save changes' : isPublished ? 'Publish' : 'Save draft'}
            </button>
          </>
        }
      />

      {error && (
        <div className="mb-5">
          <Alert>{error}</Alert>
        </div>
      )}

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-5">
          <div>
            <input
              id="blog-title"
              aria-label="Title"
              maxLength={200}
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (!slugTouched) setSlug(slugify(e.target.value));
                v.clear('title', 'slug');
              }}
              placeholder="Post title"
              className="w-full border-0 border-b-2 border-sand-300 bg-transparent px-0 py-3 text-2xl font-extrabold text-navy-800 outline-none placeholder:text-navy-800/25 focus:border-brand-500 sm:text-3xl"
              {...v.invalid('title', 'blog-title')}
            />
            <FieldError id="blog-title" message={v.errors.title} />
          </div>
          <div>
            <RichTextField
              id="blog-content"
              value={content}
              onChange={(next) => {
                setContent(next);
                v.clear('content');
              }}
              rows={24}
              placeholder={'<p>Start with a hook — why should a traveller read on?</p>\n<h2>First section</h2>\n<p>…</p>'}
            />
            <FieldError id="blog-content" message={v.errors.content} />
          </div>
          <p className="text-xs text-navy-800/45">
            {words} words · about {Math.max(1, Math.round(words / 200))} min read
          </p>
        </div>

        <div className="space-y-5 xl:sticky xl:top-24">
          <Panel title="Publishing">
            <label className="flex cursor-pointer items-center justify-between gap-3">
              <span>
                <span className="block text-sm font-bold text-navy-800">{isPublished ? 'Published' : 'Draft'}</span>
                <span className="text-xs text-navy-800/50">{isPublished ? 'Visible on the Journal' : 'Only admins can see it'}</span>
              </span>
              <input type="checkbox" checked={isPublished} onChange={(e) => setIsPublished(e.target.checked)} className="h-5 w-5 accent-brand-500" />
            </label>
          </Panel>

          <Panel title="Cover photo">
            <ImageManager
              images={images}
              onChange={(next) => setImages((prev) => (typeof next === 'function' ? next(prev) : next))}
              token={token ?? ''}
              max={1}
            />
          </Panel>

          <Panel title="Details">
            <div className="space-y-4">
              <Field label="Category" htmlFor="blog-cat">
                <select id="blog-cat" value={category} onChange={(e) => setCategory(e.target.value)} className="field">
                  <option value="">Choose…</option>
                  {[...new Set([...CATEGORIES, ...(category ? [category] : [])])].map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Summary" htmlFor="blog-excerpt" error={v.errors.excerpt} hint={`Shown on cards and in search results. ~160 characters · ${excerpt.trim().length}/300`}>
                <textarea id="blog-excerpt" rows={3} maxLength={300} value={excerpt} onChange={(e) => { setExcerpt(e.target.value); v.clear('excerpt'); }} className="field resize-y" {...v.invalid('excerpt', 'blog-excerpt')} />
              </Field>
              <Field label="Tags" htmlFor="blog-tags" hint="Comma-separated, up to 10" error={v.errors.tags}>
                <input id="blog-tags" maxLength={400} value={tags} onChange={(e) => { setTags(e.target.value); v.clear('tags'); }} placeholder="everest, trekking, spring" className="field" {...v.invalid('tags', 'blog-tags')} />
              </Field>
              <Field label="Web address" htmlFor="blog-slug" error={v.errors.slug} hint={post && slug !== post.slug ? 'Changing this breaks links already shared.' : undefined}>
                <div className="flex">
                  <span className="flex items-center border border-r-0 border-sand-300 bg-sand-100 px-2.5 text-[11px] font-bold text-navy-800/50">/blog/</span>
                  <input
                    id="blog-slug"
                    maxLength={120}
                    {...v.invalid('slug', 'blog-slug')}
                    value={slug}
                    onChange={(e) => {
                      setSlugTouched(true);
                      v.clear('slug');
                      setSlug(slugify(e.target.value.replace(/\s/g, '-')) + (e.target.value.endsWith('-') ? '-' : ''));
                    }}
                    onBlur={() => setSlug((s) => slugify(s))}
                    className="field font-mono text-xs"
                  />
                </div>
              </Field>
            </div>
          </Panel>
        </div>
      </div>
    </form>
  );
}
