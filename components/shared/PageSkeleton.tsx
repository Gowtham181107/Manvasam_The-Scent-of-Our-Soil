/**
 * The streaming fallback.
 *
 * A skeleton that keeps the page's shape — an evergreen band over an ivory
 * workspace — so the swap into real content does not jump the layout. The bars
 * pulse only when the reader has not asked for reduced motion.
 */
export function PageSkeleton({
  label,
  rows = 3,
}: {
  label: string;
  rows?: number;
}) {
  return (
    <div aria-busy="true" aria-live="polite">
      <div className="on-dark bg-emerald-deep">
        <div className="editorial-shell py-10 md:py-14">
          <p className="font-label text-gold/70">{label}</p>
          <div className="mt-5 h-9 w-2/3 max-w-lg rounded-[2px] bg-ivory-warm/12 motion-safe:animate-pulse" />
          <div className="mt-3 h-4 w-1/2 max-w-md rounded-[2px] bg-ivory-warm/10 motion-safe:animate-pulse" />
        </div>
      </div>
      <div className="surface-ivory">
        <div className="editorial-shell py-10">
          <div className="space-y-4">
            {Array.from({ length: rows }).map((_, index) => (
              <div
                key={index}
                className="h-16 rounded-[2px] border border-outline/20 bg-surface motion-safe:animate-pulse"
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
