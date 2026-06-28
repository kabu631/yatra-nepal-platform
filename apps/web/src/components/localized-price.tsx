'use client';

import { useNationality } from '@/context/nationality';
import { formatPrice } from '@/lib/format';

interface Props {
  localAmount: number;
  localCurrency: string;
  foreignAmount: number | null;
}

export default function LocalizedPrice({ localAmount, localCurrency, foreignAmount }: Props) {
  const { visitorType } = useNationality();
  const showForeign = visitorType === 'international' && foreignAmount !== null;
  return formatPrice(showForeign ? foreignAmount : localAmount, showForeign ? 'USD' : localCurrency);
}
