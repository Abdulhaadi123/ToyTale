"use client";

import { useId, useState } from "react";
import { cn } from "@/lib/cn";
import { formatPKR } from "@/lib/format";
import type { DayPoint } from "@/lib/admin/stats";

/* One series, one colour: sage-deep clears 3:1 against the card surface. The same chart is also
   available as a table (the toggle), and every bar has a hover and keyboard tooltip. */
const BAR = "var(--color-sage-deep)";

const niceMax = (v: number) => {
  if (v <= 0) return 1000;
  const pow = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / pow;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * pow;
};
const compact = (n: number) => (n >= 1_000_000 ? `${n / 1_000_000}M` : n >= 10_000 ? `${n / 1000}K` : n.toLocaleString("en-PK"));
const dayLabel = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

/** Daily revenue as columns, with a table view for anyone who prefers numbers. */
export function RevenueChart({ data }: { data: DayPoint[] }) {
  const id = useId();
  const [active, setActive] = useState<number | null>(null);
  const [table, setTable] = useState(false);
  const max = niceMax(Math.max(...data.map((d) => d.revenue), 0));
  const ticks = [0, 0.5, 1].map((t) => t * max);
  const total = data.reduce((n, d) => n + d.revenue, 0);
  const point = active !== null ? data[active] : null;

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-3">
        <p className="text-sm text-ink-soft">
          <span className="font-display text-xl font-extrabold text-ink">{formatPKR(total)}</span> in the last {data.length} days
        </p>
        <button type="button" onClick={() => setTable((t) => !t)} aria-pressed={table} className="rounded-full px-3.5 py-1.5 text-sm font-bold ring-1 ring-ink/20 hover:ring-ink">
          {table ? "Show chart" : "Show table"}
        </button>
      </div>

      {table ? (
        <div className="max-h-72 overflow-auto rounded-2xl ring-1 ring-ink/8">
          <table className="w-full text-sm">
            <caption className="sr-only">Revenue by day</caption>
            <thead className="sticky top-0 bg-bone">
              <tr>
                <th className="px-4 py-2.5 text-left font-bold">Day</th>
                <th className="px-4 py-2.5 text-right font-bold">Orders</th>
                <th className="px-4 py-2.5 text-right font-bold">Revenue</th>
              </tr>
            </thead>
            <tbody>
              {[...data].reverse().map((d) => (
                <tr key={d.date} className="border-t border-ink/8">
                  <td className="px-4 py-2">{dayLabel(d.date)}</td>
                  <td className="px-4 py-2 text-right tabular-nums">{d.orders}</td>
                  <td className="px-4 py-2 text-right tabular-nums">{formatPKR(d.revenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <figure aria-labelledby={`${id}-cap`} className="relative">
          <figcaption id={`${id}-cap`} className="sr-only">
            Revenue per day for the last {data.length} days. Use the table view for exact numbers.
          </figcaption>
          <div className="grid grid-cols-[3.2rem_minmax(0,1fr)] gap-x-2 pt-4">
            <div className="relative h-56" aria-hidden="true">
              {ticks.map((t, i) => (
                <span key={t} className="absolute right-0 -translate-y-1/2 text-xs tabular-nums text-ink-soft" style={{ bottom: `${(i / (ticks.length - 1)) * 100}%` }}>
                  {compact(t)}
                </span>
              ))}
            </div>
            <div className="relative" onMouseLeave={() => setActive(null)}>
              <div className="pointer-events-none absolute inset-x-0 top-0 h-56" aria-hidden="true">
                {ticks.map((t, i) => (
                  <span key={t} className="absolute inset-x-0 border-t border-ink/10" style={{ bottom: `${(i / (ticks.length - 1)) * 100}%` }} />
                ))}
              </div>
              <ul className="relative flex h-56 items-end">
                {data.map((d, i) => (
                  <li key={d.date} className="group relative flex h-full flex-1 items-end justify-center" onMouseEnter={() => setActive(i)}>
                    <button
                      type="button"
                      aria-label={`${dayLabel(d.date)}: ${formatPKR(d.revenue)} from ${d.orders} orders`}
                      onFocus={() => setActive(i)}
                      onBlur={() => setActive(null)}
                      className="flex h-full w-full items-end justify-center outline-none focus-visible:bg-ink/5"
                    >
                      <span
                        className={cn("block w-[62%] max-w-6 rounded-t-[4px] transition-opacity", active !== null && active !== i && "opacity-45")}
                        style={{ height: `${Math.max(d.revenue ? 1.5 : 0, (d.revenue / max) * 100)}%`, backgroundColor: BAR }}
                      />
                    </button>
                  </li>
                ))}
              </ul>
              {point && (
                <div
                  className="pointer-events-none absolute -top-2 z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-xl bg-ink px-3 py-2 text-xs text-bone shadow-lift"
                  style={{ left: `${(((active ?? 0) + 0.5) / data.length) * 100}%` }}
                  role="status"
                >
                  <span className="block font-bold">{dayLabel(point.date)}</span>
                  <span className="block tabular-nums">{formatPKR(point.revenue)}</span>
                  <span className="block text-bone/70">
                    {point.orders} {point.orders === 1 ? "order" : "orders"}
                  </span>
                </div>
              )}
              <div className="mt-2 flex justify-between text-xs text-ink-soft" aria-hidden="true">
                <span>{dayLabel(data[0].date)}</span>
                <span>{dayLabel(data[Math.floor(data.length / 2)].date)}</span>
                <span>{dayLabel(data[data.length - 1].date)}</span>
              </div>
            </div>
          </div>
        </figure>
      )}
    </div>
  );
}

/** Horizontal bars for a handful of labelled counts (order status, payment status). One colour, value at the tip. */
export function BarList({ rows, ariaLabel }: { rows: { label: string; value: number; note?: string }[]; ariaLabel: string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul aria-label={ariaLabel} className="space-y-3.5">
      {rows.map((r) => (
        <li key={r.label} className="grid grid-cols-[minmax(0,8.5rem)_minmax(0,1fr)_2.5rem] items-center gap-3 text-sm">
          <span className="truncate font-semibold" title={r.note ? `${r.label}: ${r.note}` : r.label}>
            {r.label}
          </span>
          <span className="h-4 rounded-full bg-ink/6" aria-hidden="true">
            <span className="block h-full rounded-full" style={{ width: `${(r.value / max) * 100}%`, minWidth: r.value ? "0.5rem" : 0, backgroundColor: BAR }} />
          </span>
          <span className="text-right font-bold tabular-nums">{r.value}</span>
        </li>
      ))}
    </ul>
  );
}
