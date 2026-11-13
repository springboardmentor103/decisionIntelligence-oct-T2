
import WorkspaceLayout from "../components/WorkspaceLayout";

const reports = [
    ["Decision reports", "Options, scores, pros and cons, and the final ranking."],
    ["Poll results", "Final tallies for every poll you created."],
    ["Voting analytics", "Vote distribution, trends and participation."],
    ["Community reports", "Members, activity and moderation summary."],
];

export default function Reports() {
    return (
        <WorkspaceLayout>
            <h1 className="text-3xl font-semibold">Reports and export</h1>
            <p className="mt-3 text-[#85849c]">Generate and download reports as PDF or Excel.</p>

            <div className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
                {reports.map(([title, description]) => (
                    <div key={title} className="rounded-3xl border bg-white p-7">
                        <h2 className="text-xl font-semibold">{title}</h2>
                        <p className="mt-2 min-h-16 text-sm text-[#85849c]">{description}</p>
                        <div className="mt-5 flex gap-3">
                            <button className="rounded-xl border px-5 py-3 font-semibold">PDF</button>
                            <button className="rounded-xl border px-5 py-3 font-semibold">Excel</button>
                        </div>
                    </div>
                ))}
            </div>

            <section className="mt-6 max-w-5xl rounded-3xl bg-[#100f24] p-8 text-white">
                <p className="text-sm text-[#ffba45]">Report preview</p>
                <h2 className="mt-5 text-xl">Poll results: Startup vs Corporate Job</h2>
                <div className="mt-8 space-y-6">
                    {[["Join the startup", 54], ["Corporate offer", 46]].map(([name, percent]) => (
                        <div key={name}>
                            <div className="flex justify-between text-sm"><b>{name}</b><span>{percent}%</span></div>
                            <div className="mt-3 h-2 rounded-full bg-white/20">
                                <div className="h-2 rounded-full bg-[#6957e8]" style={{ width: `${percent}%` }} />
                            </div>
                        </div>
                    ))}
                </div>
                <div className="mt-8 flex justify-between border-t border-white/20 pt-6 text-sm">
                    <p>Total votes<br /><b>128</b></p>
                    <p>Comments<br /><b>14</b></p>
                    <p>Leading option<br /><b>Join the startup</b></p>
                </div>
            </section>
        </WorkspaceLayout>
    );
}
