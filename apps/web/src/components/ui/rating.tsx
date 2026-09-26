import type { ProductRating } from '@/lib/api';

export function Stars({ value, className = 'h-3.5 w-3.5' }: { value: number; className?: string }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-hidden="true">
      {[1, 2, 3, 4, 5].map((i) => {
        const fill = Math.max(0, Math.min(1, value - (i - 1)));
        return (
          <svg key={i} viewBox="0 0 20 20" className={className}>
            <defs>
              <linearGradient id={`star-${i}-${Math.round(fill * 100)}`}>
                <stop offset={`${fill * 100}%`} stopColor="#F5B301" />
                <stop offset={`${fill * 100}%`} stopColor="#DAD2C3" />
              </linearGradient>
            </defs>
            <path
              fill={`url(#star-${i}-${Math.round(fill * 100)})`}
              d="M10 1.6l2.6 5.4 5.9.8-4.3 4.1 1 5.8L10 14.9l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z"
            />
          </svg>
        );
      })}
    </span>
  );
}

/** Real review summary; renders nothing until a product has approved reviews. */
export default function RatingSummary({ rating, className = '' }: { rating?: ProductRating; className?: string }) {
  if (!rating || rating.count === 0 || rating.average === null) return null;
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs ${className}`}>
      <Stars value={rating.average} />
      <span className="font-extrabold">{rating.average.toFixed(1)}</span>
      <span className="opacity-60">
        ({rating.count} review{rating.count === 1 ? '' : 's'})
      </span>
      <span className="sr-only">
        Rated {rating.average.toFixed(1)} out of 5 from {rating.count} reviews
      </span>
    </span>
  );
}
