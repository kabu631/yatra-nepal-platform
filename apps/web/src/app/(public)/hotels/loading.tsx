export default function Loading() {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-gradient-to-br from-rose-600 to-pink-800 h-52" />
      <div className="max-w-5xl mx-auto px-4 sm:px-6 -mt-6 space-y-4 pb-12">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="bg-white rounded-none border border-gray-100 animate-pulse flex overflow-hidden">
            <div className="w-52 h-48 bg-gray-200 shrink-0" />
            <div className="flex-1 p-5 space-y-3">
              <div className="h-5 bg-gray-100 rounded w-2/3" />
              <div className="h-4 bg-gray-100 rounded w-1/3" />
              <div className="flex gap-2">
                {[...Array(4)].map((_, j) => (
                  <div key={j} className="h-7 w-16 bg-gray-100 rounded-none" />
                ))}
              </div>
              <div className="flex justify-end gap-4 mt-auto pt-4">
                <div className="h-12 w-28 bg-gray-100 rounded-none" />
                <div className="h-10 w-28 bg-gray-100 rounded-none" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
