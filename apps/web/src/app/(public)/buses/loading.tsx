export default function Loading() {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-gradient-to-br from-indigo-700 to-violet-800 h-52" />
      <div className="max-w-5xl mx-auto px-4 sm:px-6 -mt-6 space-y-4 pb-12">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="bg-white rounded-none border border-gray-100 animate-pulse overflow-hidden">
            <div className="h-12 bg-gray-100 border-b border-gray-50" />
            <div className="p-5 flex gap-6">
              <div className="flex-1 h-16 bg-gray-100 rounded-none" />
              <div className="w-28 h-16 bg-gray-100 rounded-none" />
              <div className="w-32 h-16 bg-gray-100 rounded-none" />
            </div>
            <div className="h-10 bg-gray-50 border-t border-gray-50" />
          </div>
        ))}
      </div>
    </div>
  );
}
