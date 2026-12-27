export function DashboardSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading dashboard">
      <div className="skeleton-shimmer h-40 rounded-3xl" />
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div key={idx} className="skeleton-shimmer h-24 rounded-2xl" />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="skeleton-shimmer h-72 rounded-3xl" />
        <div className="skeleton-shimmer h-72 rounded-3xl" />
      </div>
      <div className="skeleton-shimmer h-64 rounded-3xl" />
    </div>
  );
}

export function GallerySkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading gallery">
      <div className="skeleton-shimmer h-10 w-56 rounded-xl" />
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div key={idx} className="skeleton-shimmer h-64 rounded-3xl" />
        ))}
      </div>
    </div>
  );
}

export function HistorySkeleton() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Loading history">
      <div className="skeleton-shimmer h-10 w-48 rounded-xl" />
      <div className="skeleton-shimmer h-16 rounded-2xl" />
      <div className="glass-card overflow-hidden rounded-3xl p-4 space-y-3">
        {Array.from({ length: 5 }).map((_, idx) => (
          <div key={idx} className="skeleton-shimmer h-14 rounded-xl" />
        ))}
      </div>
    </div>
  );
}
