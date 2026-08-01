export default function CatalogLoading() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 animate-pulse">
      {/* Header skeleton */}
      <div className="mb-6">
        <div className="h-8 w-48 bg-gray-200 rounded-lg mb-2" />
        <div className="h-4 w-64 bg-gray-100 rounded" />
      </div>

      {/* Filters skeleton */}
      <div className="flex flex-wrap gap-3 mb-6">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="h-9 w-28 bg-gray-200 rounded-none" />
        ))}
      </div>

      {/* Cards grid skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {[...Array(9)].map((_, i) => (
          <div key={i} className="bg-white rounded-none shadow-sm overflow-hidden">
            <div className="h-52 bg-gray-200" />
            <div className="p-4 space-y-3">
              <div className="h-4 bg-gray-200 rounded w-3/4" />
              <div className="h-3 bg-gray-100 rounded w-1/2" />
              <div className="h-3 bg-gray-100 rounded w-2/3" />
              <div className="h-8 bg-gray-200 rounded-none mt-2" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
