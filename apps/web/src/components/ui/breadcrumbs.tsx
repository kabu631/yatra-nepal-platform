import Link from 'next/link';
import JsonLd from '../json-ld';
import { breadcrumbJsonLd } from '@/lib/seo';

export interface Crumb {
  name: string;
  href: string;
}

/** Visible breadcrumb trail plus the matching BreadcrumbList structured data. */
export default function Breadcrumbs({ items, tone = 'light' }: { items: Crumb[]; tone?: 'light' | 'dark' }) {
  const trail = [{ name: 'Home', href: '/' }, ...items];
  const base = tone === 'light' ? 'text-white/60' : 'text-navy-800/50';
  const hover = tone === 'light' ? 'hover:text-white' : 'hover:text-brand-600';
  const current = tone === 'light' ? 'text-white/90' : 'text-navy-800';

  return (
    <>
      <JsonLd data={breadcrumbJsonLd(trail.map((c) => ({ name: c.name, path: c.href })))} />
      <nav aria-label="Breadcrumb" className={`text-[11px] font-bold uppercase tracking-[0.16em] ${base}`}>
        <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
          {trail.map((crumb, i) => {
            const last = i === trail.length - 1;
            return (
              <li key={crumb.href} className="flex items-center gap-2">
                {last ? (
                  <span aria-current="page" className={`max-w-[16rem] truncate ${current}`}>{crumb.name}</span>
                ) : (
                  <>
                    <Link href={crumb.href} className={`transition-colors ${hover}`}>{crumb.name}</Link>
                    <span aria-hidden="true" className="text-brand-500">/</span>
                  </>
                )}
              </li>
            );
          })}
        </ol>
      </nav>
    </>
  );
}
