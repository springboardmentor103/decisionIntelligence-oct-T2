/* Small building blocks used by the Analytics and Profile pages (plain HTML/CSS, no chart library). */

export function Kpi({ label, value, hint }) {
    return (
        <div className="rounded-2xl border bg-white p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#85849c]">{label}</p>
            <p className="mt-2 text-3xl font-semibold text-[#111126]">{value}</p>
            {hint && <p className="mt-1 text-xs text-[#aaa5bd]">{hint}</p>}
        </div>
    );
}

/** Horizontal bars for a list of { name, count }. */
export function BarList({ items, format = (n) => n, empty = "No data yet." }) {
    if (!items || items.length === 0) return <p className="text-sm text-[#85849c]">{empty}</p>;
    const max = Math.max(1, ...items.map((i) => i.count));
    return (
        <ul className="space-y-4">
            {items.map((item) => (
                <li key={item.name}>
                    <div className="flex justify-between text-sm">
                        <span className="truncate pr-3">{format(item.name)}</span>
                        <b>{item.count}</b>
                    </div>
                    <div className="mt-2 h-2 rounded-full bg-[#f1eefb]">
                        <div className="h-2 rounded-full bg-[#6957e8]" style={{ width: `${(item.count / max) * 100}%` }} />
                    </div>
                </li>
            ))}
        </ul>
    );
}

/** Vertical bars for the last days: [{ date: "2026-11-20", count: 3 }, ...]. */
export function DayBars({ days, label = "items" }) {
    if (!days || days.length === 0) return <p className="text-sm text-[#85849c]">No data yet.</p>;
    const max = Math.max(1, ...days.map((d) => d.count));
    const total = days.reduce((sum, d) => sum + d.count, 0);
    return (
        <div>
            <div className="flex h-40 items-end gap-1.5" role="img" aria-label={`${total} ${label} in the last ${days.length} days`}>
                {days.map((d) => (
                    <div key={d.date} className="group relative flex h-full flex-1 items-end">
                        <div className={`w-full rounded-t ${d.count ? "bg-[#6957e8]" : "bg-[#ebe8fc]"}`}
                             style={{ height: `${Math.max(4, (d.count / max) * 100)}%` }} />
                        <span className="pointer-events-none absolute -top-7 left-1/2 hidden -translate-x-1/2 whitespace-nowrap rounded bg-[#111126] px-2 py-1 text-xs text-white group-hover:block">
                            {d.date.slice(5)}: {d.count}
                        </span>
                    </div>
                ))}
            </div>
            <div className="mt-2 flex justify-between text-xs text-[#aaa5bd]">
                <span>{days[0].date.slice(5)}</span>
                <span>{total} {label} in {days.length} days</span>
                <span>{days[days.length - 1].date.slice(5)}</span>
            </div>
        </div>
    );
}

export function Panel({ title, children, className = "" }) {
    return (
        <section className={`rounded-3xl border bg-white p-6 ${className}`}>
            {title && <h2 className="mb-5 text-lg font-semibold">{title}</h2>}
            {children}
        </section>
    );
}
