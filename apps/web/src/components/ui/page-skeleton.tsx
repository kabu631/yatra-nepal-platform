/** Loading placeholder shaped like our pages: dark hero band, then a card grid or article. */
export default function PageSkeleton({ variant = 'grid' }: { variant?: 'grid' | 'detail' | 'article' }) {
  return (
    <div aria-busy="true" aria-live="polite">
      <span className="sr-only">Loading…</span>
      <div className={`bg-navy-950 ${variant === 'detail' ? 'h-[70svh] min-h-[520px]' : 'h-[46svh] min-h-[380px]'}`}>
        <div className="container-x flex h-full flex-col justify-end gap-4 pb-12">
          <div className="h-3 w-40 bg-white/10" />
          <div className="h-12 w-3/4 max-w-2xl bg-white/10" />
          <div className="h-4 w-1/2 max-w-md bg-white/10" />
        </div>
      </div>
      <div className="container-x py-12">
        {variant === 'grid' && (
          <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className="bg-white shadow-card">
                <div className="aspect-[4/3] skeleton" />
                <div className="space-y-3 p-5">
                  <div className="h-3 w-1/3 skeleton" />
                  <div className="h-5 w-4/5 skeleton" />
                  <div className="h-3 w-1/2 skeleton" />
                  <div className="h-8 w-1/3 skeleton" />
                </div>
              </div>
            ))}
          </div>
        )}
        {variant === 'detail' && (
          <div className="grid gap-12 lg:grid-cols-[1fr_24rem]">
            <div className="space-y-4">
              <div className="h-8 w-1/2 skeleton" />
              {Array.from({ length: 5 }, (_, i) => <div key={i} className="h-4 skeleton" style={{ width: `${95 - i * 8}%` }} />)}
              <div className="mt-8 h-64 skeleton" />
            </div>
            <div className="h-[28rem] skeleton" />
          </div>
        )}
        {variant === 'article' && (
          <div className="mx-auto max-w-3xl space-y-4">
            {Array.from({ length: 8 }, (_, i) => <div key={i} className="h-4 skeleton" style={{ width: `${100 - (i % 3) * 12}%` }} />)}
          </div>
        )}
      </div>
    </div>
  );
}
