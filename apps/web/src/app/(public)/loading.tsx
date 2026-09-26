export default function PublicLoading() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center" aria-busy="true">
      <span className="sr-only">Loading…</span>
      <span className="h-10 w-10 animate-spin border-2 border-sand-300 border-t-brand-500" aria-hidden="true" />
    </div>
  );
}
