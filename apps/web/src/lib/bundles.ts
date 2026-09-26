import type { BundleReason, ProductCard } from './api';
import { fromPrice } from './format';

/** Short label explaining why an item is suggested alongside another. */
export function bundleReasonLabel(reason: BundleReason | undefined, area: string | null | undefined): string {
  switch (reason) {
    case 'bought_together':
      return 'Often booked together';
    case 'getting_there':
      return area ? `Getting to ${area}` : 'Getting there';
    case 'stay':
      return area ? `Stay in ${area}` : 'Where to stay';
    case 'same_area':
      return area ? `Also in ${area}` : 'Nearby';
    default:
      return 'Popular add-on';
  }
}

export interface BundleTotal {
  local: number | null;       // null when items are priced in different currencies
  localCurrency: string;
  foreign: number | null;     // USD total; null unless every item has a visitor price
}

/** Sum of per-person "from" prices; only meaningful when currencies match. */
export function bundleTotal(items: ProductCard[]): BundleTotal {
  const prices = items.map((item) => fromPrice(item));
  const currency = prices[0]?.localCurrency ?? 'NPR';
  const sameCurrency = prices.every((p) => p.localCurrency === currency);
  const allForeign = prices.every((p) => p.foreign !== null);
  return {
    local: sameCurrency ? prices.reduce((sum, p) => sum + p.local, 0) : null,
    localCurrency: currency,
    foreign: allForeign ? prices.reduce((sum, p) => sum + (p.foreign ?? 0), 0) : null,
  };
}
