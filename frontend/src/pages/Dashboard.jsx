
import { Link } from "react-router-dom";
import WorkspaceLayout from "../components/WorkspaceLayout";

const stats = [
    ["Active decisions", "6"],
    ["Votes cast", "42"],
    ["Decisions closed", "11"],
    ["Participation rate", "78%"],
];

const votes = [
    ["Mon", 24], ["Tue", 38], ["Wed", 31],
    ["Thu", 52], ["Fri", 44], ["Sat", 28], ["Sun", 60],
];

const categories = [
    ["Career", 34], ["Technology", 24],
    ["Travel", 19], ["Finance", 13], ["Lifestyle", 10],
];

export default function Dashboard() {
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
                    <button className="rounded-xl border bg-white px-5 py-3 font-semibold">Export PDF</button>
                    <button className="rounded-xl border bg-white px-5 py-3 font-semibold">Export Excel</button>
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
                        <h2 className="text-xl font-semibold">Vote distribution this week</h2>
                        <span className="text-xs text-[#85849c]">Votes per day</span>
                    </div>

                    <div className="mt-12 flex h-64 items-end justify-around gap-3 border-b pb-2">
                        {votes.map(([day, value]) => (
                            <div key={day} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                                <span className="text-xs text-[#85849c]">{value}</span>
                                <div
                                    className={`w-full max-w-[72px] rounded-t-xl ${day === "Sun" ? "bg-[#ffba45]" : "bg-[#6957e8]"}`}
                                    style={{ height: `${value * 2.5}%` }}
                                />
                                <span className="text-xs text-[#85849c]">{day}</span>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="rounded-3xl bg-[#100f24] p-7 text-white">
                    <h2 className="text-xl font-semibold">Popular categories</h2>
                    <div className="mt-7 space-y-5">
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
                    {["Startup vs Corporate Job", "Goa vs Bali", "Remote vs Office Work"].map((item) => (
                        <div key={item} className="border-b py-5 font-medium">{item}</div>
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
