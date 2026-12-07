import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import WorkspaceLayout from "../components/WorkspaceLayout";
import { categoryLabel, decisionApi, statusLabel } from "../api";
import { errorMessage } from "../api/client";
import { getCached, setCached } from "../api/pageCache";
import { prefetchDecision, warmOn } from "../api/pageData";

const FILTERS = [
    ["All", null],
    ["Active", "ACTIVE"],
    ["Draft", "DRAFT"],
    ["Closed", "CLOSED"],
    ["Decided", "DECIDED"],
];

const STATUS_STYLE = {
    ACTIVE: "bg-green-100 text-green-700",
    DRAFT: "bg-amber-100 text-amber-700",
    CLOSED: "bg-gray-100 text-gray-600",
    DECIDED: "bg-purple-100 text-[#6957e8]",
};

export default function DecisionBoards() {
    const navigate = useNavigate();
    // Show the last loaded boards straight away, then refresh them in the background.
    const [boards, setBoards] = useState(() => getCached("boards") || []);
    const [filter, setFilter] = useState("All");
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(() => !getCached("boards"));
    const [error, setError] = useState("");

    useEffect(() => {
        decisionApi
            .list()
            .then((list) => {
                setCached("boards", list);
                setBoards(list);
            })
            .catch((e) => setError(errorMessage(e)))
            .finally(() => setLoading(false));
    }, []);

    const wanted = FILTERS.find(([name]) => name === filter)[1];
    const visible = boards.filter(
        (board) =>
            (!wanted || board.status === wanted) &&
            board.title.toLowerCase().includes(search.trim().toLowerCase())
    );

    return (
        <WorkspaceLayout>
            <header className="flex flex-wrap justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-semibold">Decision boards</h1>
                    <p className="mt-3 text-[#85849c]">Compare, vote and keep every important choice organized.</p>
                </div>
                <Link to="/create-decision" className="inline-flex items-center self-start rounded-xl bg-[#6957e8] px-6 py-3.5 font-semibold text-white hover:bg-[#5846d4]">
                    + New board
                </Link>
            </header>

            <div className="mt-8 flex flex-wrap items-center gap-3">
                {FILTERS.map(([name]) => (
                    <button key={name} onClick={() => setFilter(name)}
                            className={`rounded-full border px-5 py-2.5 text-sm font-medium transition ${filter === name ? "border-[#6957e8] bg-[#6957e8] text-white" : "bg-white hover:border-[#6957e8]"}`}>
                        {name}
                    </button>
                ))}
                <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search boards..."
                    className="ml-auto w-full rounded-full border bg-white px-5 py-2.5 text-sm outline-none focus:border-[#6957e8] sm:w-64"
                />
            </div>

            {loading && (
                <div className="mt-6 grid animate-pulse gap-5 md:grid-cols-2 xl:grid-cols-3" aria-label="Loading decisions">
                    {[0, 1, 2].map((i) => <div key={i} className="h-52 rounded-3xl border bg-white" />)}
                </div>
            )}
            {error && <p className="mt-8 rounded-xl bg-red-50 p-4 text-sm text-red-600">{error}</p>}
            {!loading && !error && visible.length === 0 && (
                <p className="mt-8 text-[#85849c]">No decision boards yet. Click "+ New board" to create one.</p>
            )}

            <div className="mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                {visible.map((board) => (
                    <article key={board.id} className="flex flex-col rounded-3xl border bg-white p-7 transition hover:shadow-lg hover:shadow-purple-100">
                        <span className="self-start rounded-lg bg-[#eeeaff] px-3 py-2 text-xs font-bold uppercase text-[#6957e8]">
                            {categoryLabel(board.category)}
                        </span>
                        <h2 className="mt-6 text-xl font-semibold">{board.title}</h2>
                        <p className="mt-3 text-sm text-[#85849c]">
                            {board.optionCount} options · by {board.owner ? "you" : board.ownerName}
                        </p>
                        <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-7">
                            <span className={`rounded-full px-3 py-1.5 text-xs font-semibold ${STATUS_STYLE[board.status] || "bg-gray-100"}`}>
                                {statusLabel(board.status)}
                            </span>
                            <button {...warmOn(() => prefetchDecision(board.id))} onClick={() => navigate(`/decisions/${board.id}`)}
                                    className="rounded-xl border px-5 py-2.5 text-sm font-semibold hover:border-[#6957e8] hover:text-[#6957e8]">
                                View details
                            </button>
                        </div>
                    </article>
                ))}
            </div>
        </WorkspaceLayout>
    );
}
