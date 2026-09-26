'use client';

import { useMemo, useRef, useState } from 'react';

/**
 * HTML editor for CMS pages and journal posts: a plain textarea with a small
 * formatting toolbar and a live preview in the site's article style. The public
 * pages sanitise this HTML again before rendering (lib/sanitize-rich-text).
 */

const ALLOWED = new Set([
  'P', 'BR', 'STRONG', 'B', 'EM', 'I', 'U', 'S', 'BLOCKQUOTE', 'CODE', 'PRE', 'H2', 'H3', 'H4', 'UL', 'OL', 'LI',
  'A', 'IMG', 'FIGURE', 'FIGCAPTION', 'TABLE', 'THEAD', 'TBODY', 'TR', 'TH', 'TD', 'HR', 'SPAN',
]);
const ATTRS: Record<string, string[]> = { A: ['href', 'title'], IMG: ['src', 'alt', 'title'], TH: ['colspan', 'rowspan'], TD: ['colspan', 'rowspan'] };

/** Browser-side mirror of the public allow-list, used only for the preview pane. */
function previewHtml(html: string): string {
  const doc = new DOMParser().parseFromString(`<div>${html}</div>`, 'text/html');
  const root = doc.body.firstElementChild;
  if (!root) return '';
  const walk = (el: Element) => {
    for (const child of Array.from(el.children)) {
      if (!ALLOWED.has(child.tagName)) {
        // Keep the text of unknown wrappers, drop scripts/styles entirely.
        if (['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED'].includes(child.tagName)) child.remove();
        else child.replaceWith(...Array.from(child.childNodes));
        continue;
      }
      for (const attr of Array.from(child.attributes)) {
        const ok = (ATTRS[child.tagName] ?? []).includes(attr.name);
        const badUrl = (attr.name === 'href' || attr.name === 'src') && !/^(https?:|mailto:|\/)/i.test(attr.value.trim());
        if (!ok || badUrl) child.removeAttribute(attr.name);
      }
      walk(child);
    }
  };
  walk(root);
  return root.innerHTML;
}

type Wrap = { label: string; title: string; before: string; after: string; block?: boolean };

const TOOLS: Wrap[] = [
  { label: 'H2', title: 'Section heading', before: '<h2>', after: '</h2>', block: true },
  { label: 'H3', title: 'Sub-heading', before: '<h3>', after: '</h3>', block: true },
  { label: 'P', title: 'Paragraph', before: '<p>', after: '</p>', block: true },
  { label: 'B', title: 'Bold', before: '<strong>', after: '</strong>' },
  { label: 'I', title: 'Italic', before: '<em>', after: '</em>' },
  { label: '•', title: 'Bulleted list', before: '<ul>\n  <li>', after: '</li>\n</ul>', block: true },
  { label: '1.', title: 'Numbered list', before: '<ol>\n  <li>', after: '</li>\n</ol>', block: true },
  { label: '❝', title: 'Quote', before: '<blockquote>', after: '</blockquote>', block: true },
];

export default function RichTextField({
  id,
  value,
  onChange,
  rows = 18,
  placeholder,
}: {
  id?: string;
  value: string;
  onChange: (v: string) => void;
  rows?: number;
  placeholder?: string;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const [tab, setTab] = useState<'write' | 'preview'>('write');
  const preview = useMemo(() => (tab === 'preview' && typeof window !== 'undefined' ? previewHtml(value) : ''), [tab, value]);

  function insert(before: string, after = '', block = false) {
    const el = ref.current;
    if (!el) return;
    const { selectionStart: s, selectionEnd: e } = el;
    const selected = value.slice(s, e);
    const lead = block && s > 0 && value[s - 1] !== '\n' ? '\n' : '';
    const next = `${value.slice(0, s)}${lead}${before}${selected}${after}${value.slice(e)}`;
    onChange(next);
    requestAnimationFrame(() => {
      el.focus();
      const caret = s + lead.length + before.length + selected.length;
      el.setSelectionRange(selected ? caret + after.length : caret, selected ? caret + after.length : caret);
    });
  }

  function link() {
    const url = prompt('Link address (https://… or /page)');
    if (!url) return;
    if (!/^(https?:\/\/|\/|mailto:)/i.test(url)) return alert('Use an address starting with https://, / or mailto:');
    insert(`<a href="${url.replace(/"/g, '&quot;')}">`, '</a>');
  }

  function image() {
    const url = prompt('Image address (https://…)');
    if (!url) return;
    if (!/^https?:\/\//i.test(url)) return alert('Use an image address starting with https://');
    const alt = prompt('Describe the image for screen readers and search engines') ?? '';
    insert(`<figure>\n  <img src="${url.replace(/"/g, '&quot;')}" alt="${alt.replace(/"/g, '&quot;')}" />\n  <figcaption>`, '</figcaption>\n</figure>', true);
  }

  return (
    <div className="border border-sand-300 bg-white focus-within:border-brand-500">
      <div className="flex flex-wrap items-center gap-1 border-b border-sand-200 bg-sand-50 px-2 py-1.5">
        {tab === 'write' &&
          TOOLS.map((t) => (
            <button
              key={t.label}
              type="button"
              title={t.title}
              aria-label={t.title}
              onClick={() => insert(t.before, t.after, t.block)}
              className="flex h-8 min-w-8 items-center justify-center px-2 text-xs font-extrabold text-navy-800/70 hover:bg-white hover:text-navy-800"
            >
              {t.label}
            </button>
          ))}
        {tab === 'write' && (
          <>
            <button type="button" onClick={link} title="Link" className="flex h-8 items-center px-2 text-xs font-extrabold text-navy-800/70 hover:bg-white hover:text-navy-800">
              Link
            </button>
            <button type="button" onClick={image} title="Image" className="flex h-8 items-center px-2 text-xs font-extrabold text-navy-800/70 hover:bg-white hover:text-navy-800">
              Image
            </button>
          </>
        )}
        <div className="ml-auto flex border border-sand-300 bg-white p-0.5">
          {(['write', 'preview'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              aria-pressed={tab === t}
              className={`px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.12em] ${tab === t ? 'bg-navy-800 text-white' : 'text-navy-800/55'}`}
            >
              {t === 'write' ? 'Write' : 'Preview'}
            </button>
          ))}
        </div>
      </div>
      {tab === 'write' ? (
        <textarea
          id={id}
          ref={ref}
          rows={rows}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          spellCheck
          className="block w-full resize-y bg-white px-4 py-3 font-mono text-[13px] leading-relaxed text-navy-800 outline-none placeholder:text-navy-800/35"
        />
      ) : (
        <div className="cms-content max-h-[70vh] min-h-[20rem] overflow-y-auto px-6 py-5" dangerouslySetInnerHTML={{ __html: preview || '<p><em>Nothing to preview yet.</em></p>' }} />
      )}
    </div>
  );
}
