import { cn } from "@/lib/utils";

function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      className={cn("skeleton-shimmer rounded-xl", className)}
      {...props}
    />
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#111827] p-3 space-y-3">
      <div className="aspect-[4/3] w-full rounded-xl skeleton-shimmer" />
      <div className="space-y-2 pt-1">
        <div className="h-3 w-1/3 rounded-md skeleton-shimmer" />
        <div className="h-4 w-4/5 rounded-md skeleton-shimmer" />
        <div className="h-3 w-1/4 rounded-md skeleton-shimmer" />
      </div>
      <div className="flex items-center justify-between pt-2">
        <div className="h-5 w-16 rounded-md skeleton-shimmer" />
        <div className="h-8 w-16 rounded-lg skeleton-shimmer" />
      </div>
    </div>
  );
}

export { Skeleton };
