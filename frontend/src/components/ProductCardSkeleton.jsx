export default function ProductCardSkeleton() {
  return (
    <div className="bg-neutral-900 border border-neutral-800 rounded-lg overflow-hidden animate-pulse">
      <div className="aspect-[4/3] bg-neutral-800" />
      <div className="p-5 space-y-3">
        <div className="h-3 bg-neutral-800 rounded w-1/4" />
        <div className="h-5 bg-neutral-800 rounded w-3/4" />
        <div className="h-4 bg-neutral-800 rounded w-1/2" />
        <div className="h-6 bg-neutral-800 rounded w-1/3" />
      </div>
    </div>
  );
}
