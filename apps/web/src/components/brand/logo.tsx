import Link from 'next/link';

/** The mountain mark — same artwork as the favicon and app icons. */
export function BrandMark({ className = 'h-9 w-9' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true" focusable="false">
      <rect width="32" height="32" fill="#19284D" />
      <path d="M9.9 14.1 L11.6 13 L13 14.6 L14.4 13 L16.1 14.1 L22.5 25.5 L3.5 25.5 Z" fill="#C4CEE3" />
      <path d="M13 8.5 L16.1 14.1 L14.4 13 L13 14.6 L11.6 13 L9.9 14.1 Z" fill="#FFFFFF" />
      <path d="M14.5 25.5 L21.25 13.5 L28.5 25.5 Z" fill="#FF5B00" />
    </svg>
  );
}

interface LogoProps {
  /** "light" for dark backgrounds (white wordmark). */
  tone?: 'dark' | 'light';
  tagline?: boolean;
  className?: string;
}

export default function Logo({ tone = 'dark', tagline = true, className = '' }: LogoProps) {
  const text = tone === 'light' ? 'text-white' : 'text-navy-800';
  const sub = tone === 'light' ? 'text-white/60' : 'text-navy-800/45';
  return (
    <Link href="/" className={`group flex items-center gap-3 ${className}`} aria-label="Yatra Nepal — home">
      <BrandMark className="h-9 w-9 shrink-0 transition-transform duration-500 group-hover:-translate-y-0.5" />
      <span className="flex flex-col leading-none">
        <span className={`font-heading text-[1.35rem] font-extrabold tracking-tight ${text} transition-colors`}>
          Yatra<span className="text-brand-500">Nepal</span>
        </span>
        {tagline && (
          <span className={`mt-1 text-[9px] font-bold uppercase tracking-[0.32em] ${sub} transition-colors`}>
            Himalayan journeys
          </span>
        )}
      </span>
    </Link>
  );
}
