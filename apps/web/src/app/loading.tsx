export default function RootLoading() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-sand-50" aria-busy="true">
      <span className="sr-only">Loading…</span>
      <span className="h-10 w-10 animate-spin border-2 border-sand-300 border-t-brand-500" aria-hidden="true" />
    </div>
  );
}
