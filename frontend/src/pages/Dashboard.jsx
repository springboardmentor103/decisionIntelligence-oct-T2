
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { categoryLabel, communityApi, decisionApi } from "../api";
import { downloadCsv, printPage } from "../api/export";
import { loadMyPollResults, pollReportRows } from "../api/reportData";
import WorkspaceLayout from "../components/WorkspaceLayout";

export default function Dashboard() {
    const [decisions, setDecisions] = useState([]);
    const [communities, setCommunities] = useState([]);
    const [pollStats, setPollStats] = useState([]); // [{ label, voters }] real poll results

    useEffect(() => {
        decisionApi.list({ scope: "mine" }).then(setDecisions).catch(() => {});
        communityApi.list().then(setCommunities).catch(() => {});
        loadMyPollResults()
            .then(({ rows }) => setPollStats(rows.map(({ poll, results }) => ({ label: poll.question, voters: results.totalVoters }))))
            .catch(() => {});
    }, []);

    const exportExcel = async () => downloadCsv("poll-results.csv", await pollReportRows());
    const votesTotal = pollStats.reduce((sum, p) => sum + p.voters, 0);
    const topPolls = [...pollStats].sort((x, y) => y.voters - x.voters).slice(0, 7);
    const maxVoters = Math.max(1, ...topPolls.map((p) => p.voters));

    const count = (status) => decisions.filter((d) => d.status === status).length;
    const stats = [
        ["Active decisions", String(count("ACTIVE"))],
        ["Votes received", String(votesTotal)],
        ["Decisions closed", String(count("CLOSED") + count("DECIDED"))],
        ["Communities joined", String(communities.filter((c) => c.myRole).length)],
    ];

    // Share of your decisions per category, worked out from the real data.
    const categories = Object.entries(
        decisions.reduce((acc, d) => ({ ...acc, [d.category]: (acc[d.category] || 0) + 1 }), {})
    )
        .map(([name, n]) => [categoryLabel(name), Math.round((n / decisions.length) * 100)])
        .sort((x, y) => y[1] - x[1])
        .slice(0, 5);

    const activeList = decisions.filter((d) => d.status === "ACTIVE").slice(0, 5);

    return (
        <WorkspaceLayout>
            <header className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-semibold">Your decision dashboard</h1>
                    <p className="mt-3 text-sm text-[#85849c]">
                        Manage your decisions, communities, and voting activity.
                    </p>
                </div>
                <div className="flex gap-3">
                    <button onClick={printPage} className="rounded-xl border bg-white px-5 py-3 font-semibold hover:border-[#6957e8]">Export PDF</button>
                    <button onClick={exportExcel} className="rounded-xl border bg-white px-5 py-3 font-semibold hover:border-[#6957e8]">Export Excel</button>
                </div>
            </header>

            <section className="mt-9 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
                {stats.map(([label, value], index) => (
                    <div key={label} className={`rounded-3xl border p-7 ${index === 0 ? "bg-[#100f24] text-white" : "bg-white"}`}>
                        <p className="text-sm opacity-70">{label}</p>
                        <h2 className="mt-5 text-4xl font-bold">{value}</h2>
                    </div>
                ))}
            </section>

            <section className="mt-6 grid gap-6 xl:grid-cols-[1.5fr_1fr]">
                <div className="rounded-3xl border bg-white p-7">
                    <div className="flex justify-between">
                        <h2 className="text-xl font-semibold">Votes per poll</h2>
                        <span className="text-xs text-[#85849c]">Live results</span>
                    </div>

                    {topPolls.length === 0 && (
                        <p className="mt-10 text-[#85849c]">No poll results yet. Publish a decision, create a poll and vote to see results here.</p>
                    )}
                    {topPolls.length > 0 && (
                        <div className="mt-12 flex h-64 items-end justify-around gap-3 border-b pb-2">
                            {topPolls.map((poll, i) => (
                                <div key={i} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2">
                                    <span className="text-xs text-[#85849c]">{poll.voters}</span>
                                    <div className={`w-full max-w-[72px] rounded-t-xl ${i === 0 ? "bg-[#ffba45]" : "bg-[#6957e8]"}`}
                                         style={{ height: `${Math.max(4, (poll.voters / maxVoters) * 80)}%` }} />
                                    <span className="w-full truncate text-center text-xs text-[#85849c]" title={poll.label}>{poll.label}</span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                <div className="rounded-3xl bg-[#100f24] p-7 text-white">
                    <h2 className="text-xl font-semibold">Popular categories</h2>
                    <div className="mt-7 space-y-5">
                        {categories.length === 0 && <p className="text-sm text-white/60">Create a decision to see your categories.</p>}
                        {categories.map(([name, value], index) => (
                            <div key={name}>
                                <div className="flex justify-between text-sm">
                                    <span>{name}</span><b>{value}%</b>
                                </div>
                                <div className="mt-2 h-2 rounded-full bg-[#302d50]">
                                    <div
                                        className={`h-2 rounded-full ${index < 2 ? "bg-[#6957e8]" : "bg-[#ffba45]"}`}
                                        style={{ width: `${value}%` }}
                                    />
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            <section className="mt-6 grid gap-6 lg:grid-cols-2">
                <div className="rounded-3xl border bg-white p-7">
                    <div className="flex justify-between">
                        <h2 className="text-xl font-semibold">Active decisions</h2>
                        <Link to="/decisions" className="text-sm text-[#6957e8]">View all →</Link>
                    </div>
                    {activeList.length === 0 && <p className="mt-5 text-[#85849c]">No active decisions yet.</p>}
                    {activeList.map((item) => (
                        <Link key={item.id} to={`/decisions/${item.id}`} className="block border-b py-5 font-medium hover:text-[#6957e8]">
                            {item.title}
                        </Link>
                    ))}
                </div>

                <div className="rounded-3xl border bg-white p-7">
                    <h2 className="text-xl font-semibold">Community activity</h2>
                    <p className="mt-4 text-[#85849c]">Your community is helping you make better decisions.</p>
                    <Link to="/communities" className="mt-6 inline-block rounded-xl bg-[#6957e8] px-5 py-3 font-semibold text-white">
                        Explore communities
                    </Link>
                </div>
            </section>
        </WorkspaceLayout>
    );
}
