import Price from '../ui/price';

/** Fixed bottom bar on phones: price at a glance and a jump to the booking form. */
export default function MobileBookBar({ local, localCurrency, foreign, unit }: { local: number; localCurrency: string; foreign: number | null; unit: string }) {
  return (
    <div data-book-bar className="fixed inset-x-0 bottom-0 z-40 border-t border-sand-200 bg-white/95 px-4 py-3 backdrop-blur lg:hidden" style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}>
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-navy-800/45">From</p>
          <p className="text-lg font-extrabold leading-tight text-navy-800">
            <Price local={local} localCurrency={localCurrency} foreign={foreign} />
            <span className="ml-1 text-[11px] font-semibold text-navy-800/45">{unit}</span>
          </p>
        </div>
        <a href="#book" className="btn btn-primary !px-5 !py-3">Check dates</a>
      </div>
    </div>
  );
}
