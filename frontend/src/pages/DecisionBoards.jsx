
import { useState } from "react";
import { Link } from "react-router-dom";
import WorkspaceLayout from "../components/WorkspaceLayout";

const boards = [
    { category: "Career", title: "Startup vs Corporate Job", votes: 128, status: "Active", result: "Leading: Startup", percent: 65 },
    { category: "Travel", title: "Goa vs Bali", votes: 76, status: "Active", result: "Leading: Bali", percent: 38 },
    { category: "Lifestyle", title: "Remote vs Office Work", votes: 54, status: "Active", result: "Too close to call", percent: 25 },
    { category: "Education", title: "MBA vs Job", votes: 39, status: "Draft", result: "Draft", percent: 20 },
    { category: "Technology", title: "iPhone vs Samsung", votes: 204, status: "Closed", result: "Closed", percent: 90 },
];

export default function DecisionBoards() {
    const [filter, setFilter] = useState("All");

    const filtered = filter === "All"
        ? boards
        : boards.filter((board) => board.status === filter);

    return (
        <WorkspaceLayout>
            <header className="flex flex-wrap justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-semibold">Decision boards</h1>
                    <p className="mt-3 text-[#85849c]">Compare, vote and keep every important choice organized.</p>
                </div>
                <Link to="/create-decision" className="rounded-xl bg-[#6957e8] px-6 py-4 font-semibold text-white">
                    + New board
                </Link>
            </header>

            <div className="mt-8 flex flex-wrap gap-3">
                {["All", "Active", "Draft", "Closed"].map((item) => (
                    <button key={item} onClick={() => setFilter(item)}
                            className={`rounded-full border px-5 py-3 ${filter === item ? "bg-[#6957e8] text-white" : "bg-white"}`}>
                        {item}
                    </button>
                ))}
            </div>

            <div className="mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                {filtered.map((board) => (
                    <article key={board.title} className="rounded-3xl border bg-white p-7">
            <span className="rounded-lg bg-[#eeeaff] px-3 py-2 text-xs font-bold uppercase text-[#6957e8]">
              {board.category}
            </span>
                        <h2 className="mt-7 text-xl font-semibold">{board.title}</h2>
                        <p className="mt-3 text-sm text-[#85849c]">{board.votes} votes · Updated recently</p>
                        <div className="mt-2 h-2 rounded-full bg-[#ebe8f4]">
                            <div className="h-2 rounded-full bg-[#6957e8]" style={{ width: `${board.percent}%` }} />
                        </div>
                        <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
                            <span className="rounded-full bg-[#eeeaff] px-3 py-2 text-xs text-[#6957e8]">{board.result}</span>
                            <button className="rounded-xl border px-5 py-3 font-semibold">View details</button>
                        </div>
                    </article>
                ))}
            </div>
        </WorkspaceLayout>
    );
}
