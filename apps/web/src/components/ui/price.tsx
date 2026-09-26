import { formatPrice } from '@/lib/format';

interface Props {
  local: number;           // smallest currency unit
  localCurrency: string;
  foreign?: number | null; // USD cents for international visitors
  className?: string;
}

/**
 * Renders both prices and lets CSS show the one matching <html data-visitor>
 * (set before first paint), so static pages never flash the wrong currency.
 * Without an international price, everyone sees the local price.
 */
export default function Price({ local, localCurrency, foreign, className = '' }: Props) {
  if (foreign == null) {
    return <span className={className}>{formatPrice(local, localCurrency)}</span>;
  }
  return (
    <span className={`price-dual ${className}`}>
      <span className="price-local">{formatPrice(local, localCurrency)}</span>
      <span className="price-intl">{formatPrice(foreign, 'USD')}</span>
    </span>
  );
}
