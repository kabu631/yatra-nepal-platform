'use client';

import { useNationality } from '@/context/nationality';
import { formatPrice } from '@/lib/format';

interface Props {
  priceAmount: number;               // NPR paisa
  priceCurrency: string;
  foreignPriceAmount: number | null; // USD cents (admin-set, includes permits)
  priceUnit?: string;
}

export default function HeroPrice({ priceAmount, priceCurrency, foreignPriceAmount, priceUnit }: Props) {
  const { visitorType } = useNationality();
  const isInt = visitorType === 'international';

  const hasInternationalPrice = foreignPriceAmount !== null || priceCurrency === 'USD';
  const amount = isInt && foreignPriceAmount !== null ? foreignPriceAmount : priceAmount;
  const currency = isInt && foreignPriceAmount !== null ? 'USD' : priceCurrency;

  return (
    <div className="bg-white/10 rounded-none px-4 py-3">
      <p className="text-xs text-white/60 mb-0.5">
        From{priceUnit ? ` / ${priceUnit}` : ''}
        {isInt && !hasInternationalPrice && (
          <span className="ml-1 opacity-70">(international price unavailable)</span>
        )}
      </p>
      <p className="font-bold">{formatPrice(amount, currency)}</p>
    </div>
  );
}
