export default function BlogPostLoading() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 animate-pulse">
      <div className="h-6 w-24 bg-gray-200 rounded mb-6" />
      <div className="h-10 bg-gray-200 rounded w-4/5 mb-3" />
      <div className="h-10 bg-gray-200 rounded w-3/5 mb-6" />
      <div className="h-64 bg-gray-200 rounded-none mb-8" />
      <div className="space-y-3">
        {[...Array(8)].map((_, i) => (
          <div key={i} className={`h-4 bg-gray-100 rounded ${i % 3 === 2 ? 'w-3/4' : 'w-full'}`} />
        ))}
      </div>
    </div>
  );
}
