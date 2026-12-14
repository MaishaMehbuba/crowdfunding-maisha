const SkeletonCard = () => (
  <div className="overflow-hidden rounded-xl border border-ink/10 dark:border-paper/10 bg-white dark:bg-forest-light">
    <div className="h-44 animate-pulse bg-ink/10 dark:bg-paper/10" />
    <div className="space-y-3 p-4">
      <div className="h-4 w-3/4 animate-pulse rounded bg-ink/10 dark:bg-paper/10" />
      <div className="h-3 w-1/2 animate-pulse rounded bg-ink/10 dark:bg-paper/10" />
      <div className="h-2 w-full animate-pulse rounded-full bg-ink/10 dark:bg-paper/10" />
      <div className="h-8 w-28 animate-pulse rounded-full bg-ink/10 dark:bg-paper/10" />
    </div>
  </div>
);

export default SkeletonCard;
