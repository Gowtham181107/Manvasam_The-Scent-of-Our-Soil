import { cn } from "@/lib/utils";

export interface ImpactSeries {
  label: string;
  value: number;
}

/**
 * A proportional bar list.
 *
 * The bars are decoration over a real table: every number is present as text, so
 * the chart is readable with a screen reader, at high zoom, and in print. Bars are
 * scaled to the largest value in the set, and a set of zeros renders as an honest
 * empty rail rather than a fabricated slope.
 */
export function ImpactBars({
  series,
  tone = "dark",
  emptyLabel,
}: {
  series: ImpactSeries[];
  tone?: "dark" | "light";
  emptyLabel: string;
}) {
  const max = Math.max(1, ...series.map((item) => item.value));
  const allZero = series.every((item) => item.value === 0);
  const light = tone === "light";

  return (
    <table className="w-full border-collapse text-left">
      <caption className="sr-only">{emptyLabel}</caption>
      <tbody>
        {series.map((item) => {
          const width = allZero ? 0 : Math.round((item.value / max) * 100);
          return (
            <tr key={item.label} className="align-middle">
              <th
                scope="row"
                className={cn(
                  "w-40 py-1.5 pr-3 font-label font-normal",
                  light ? "text-ivory-warm/60" : "text-muted-foreground"
                )}
              >
                {item.label}
              </th>
              <td className="py-1.5">
                <div
                  aria-hidden="true"
                  className={cn(
                    "h-2 w-full overflow-hidden rounded-[1px]",
                    light ? "bg-ivory-warm/15" : "bg-surface-high"
                  )}
                >
                  <div
                    className={cn("h-full", light ? "bg-gold-bright" : "bg-emerald-moss")}
                    style={{ width: `${width}%` }}
                  />
                </div>
              </td>
              <td
                className={cn(
                  "w-12 py-1.5 pl-3 text-right font-mono text-[12px] tabular-nums",
                  light ? "text-ivory-warm" : "text-foreground"
                )}
              >
                {item.value}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
