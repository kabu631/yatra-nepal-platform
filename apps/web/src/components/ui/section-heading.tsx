import Link from 'next/link';
import type { ReactNode } from 'react';
import Reveal from './reveal';

interface Props {
  eyebrow: string;
  title: ReactNode;
  description?: ReactNode;
  action?: { href: string; label: string };
  align?: 'left' | 'center';
  tone?: 'dark' | 'light';
  as?: 'h1' | 'h2';
}

/** Eyebrow + big heading (+ optional intro and "see all" link) used by every section. */
export default function SectionHeading({ eyebrow, title, description, action, align = 'left', tone = 'dark', as: Tag = 'h2' }: Props) {
  const center = align === 'center';
  const heading = tone === 'light' ? 'text-white' : 'text-navy-800';
  const body = tone === 'light' ? 'text-white/65' : 'text-navy-800/60';

  return (
    <div className={`flex flex-col gap-6 ${center ? 'items-center text-center' : 'md:flex-row md:items-end md:justify-between'}`}>
      <Reveal className="max-w-2xl">
        <p className="eyebrow">{eyebrow}</p>
        <Tag className={`mt-4 text-3xl font-extrabold leading-[1.08] sm:text-4xl lg:text-5xl ${heading}`}>{title}</Tag>
        {description && <p className={`mt-4 text-base leading-relaxed ${body}`}>{description}</p>}
      </Reveal>
      {action && (
        <Link
          href={action.href}
          className={`group inline-flex shrink-0 items-center gap-2 text-xs font-extrabold uppercase tracking-[0.16em] ${
            tone === 'light' ? 'text-white' : 'text-navy-800'
          } hover:text-brand-500`}
        >
          {action.label}
          <svg className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
            <path d="M4 10h12m-5-5l5 5-5 5" />
          </svg>
        </Link>
      )}
    </div>
  );
}
