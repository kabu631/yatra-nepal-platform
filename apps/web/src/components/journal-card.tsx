import Link from 'next/link';
import type { JournalEntry } from '@/lib/journal';
import { formatJournalDate } from '@/lib/journal';
import SmartImage from './ui/smart-image';

export default function JournalCard({ entry, featured = false, sizes }: { entry: JournalEntry; featured?: boolean; sizes?: string }) {
  return (
    <article className="zoom-parent group relative flex h-full flex-col border border-brand-500/70 bg-white shadow-card transition-[border-color,box-shadow] duration-500 hover:border-brand-500 hover:shadow-lift">
      <div className={`relative overflow-hidden bg-navy-800 ${featured ? 'aspect-[16/10]' : 'aspect-[4/3]'}`}>
        <SmartImage
          src={entry.image.src}
          fallback={entry.image.fallback}
          alt={entry.image.alt}
          fill
          sizes={sizes ?? '(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw'}
          className="zoom-img object-cover"
        />
        <span className="absolute left-4 top-4 bg-white/95 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.16em] text-navy-800">
          {entry.category}
        </span>
      </div>
      <div className={`flex flex-1 flex-col ${featured ? 'p-6 sm:p-8' : 'p-5 sm:p-6'}`}>
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-navy-800/45">
          <time dateTime={entry.date}>{formatJournalDate(entry.date)}</time> · {entry.readMinutes} min read
        </p>
        <h3 className={`mt-2 font-extrabold leading-snug text-navy-800 ${featured ? 'text-2xl sm:text-3xl' : 'text-xl'}`}>
          <Link href={`/blog/${entry.slug}`} className="transition-colors after:absolute after:inset-0 after:content-[''] group-hover:text-brand-600">
            {entry.title}
          </Link>
        </h3>
        <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-navy-800/60">{entry.excerpt}</p>
        <p className="mt-auto pt-4 text-xs font-bold text-navy-800/70">By {entry.author}</p>
      </div>
    </article>
  );
}
