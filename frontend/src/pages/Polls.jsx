import { useCallback, useEffect, useState } from "react";
import WorkspaceLayout from "../components/WorkspaceLayout";
import { pollApi } from "../api";
import { fetchPollsPage, getCached, setCached } from "../api/pageData";
import { errorMessage, session } from "../api/client";

const POLL_TYPES = [
    ["SINGLE_CHOICE", "Single choice"],
    ["MULTIPLE_CHOICE", "Multiple choice"],
    ["RATING", "Rating (1-5)"],
];

/* One poll card: shows the choices, lets the user vote, and shows live results. */
function PollCard({ poll, onChanged, onDeleted }) {
    const me = session.user();
    const isOwner = me && poll.createdBy === me.id;
    const closed = poll.status === "CLOSED";

    const [picked, setPicked] = useState([]); // option ids (single / multiple)
    const [ratings, setRatings] = useState({}); // { optionId: 1-5 }
    const [results, setResults] = useState(() => getCached(`results:${poll.id}`) || null);
    const [error, setError] = useState("");
    const [deleting, setDeleting] = useState(false);

    const loadResults = useCallback(async () => {
        try {
            const fresh = await pollApi.results(poll.id);
            setCached(`results:${poll.id}`, fresh);
            setResults(fresh);
        } catch (e) {
            setError(errorMessage(e));
        }
    }, [poll.id]);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- loading data from the backend on page open
        if (poll.hasVoted || closed) loadResults();
    }, [poll.hasVoted, closed, loadResults]);

    const toggle = (optionId) => {
        if (poll.pollType === "SINGLE_CHOICE") setPicked([optionId]);
        else setPicked((old) => (old.includes(optionId) ? old.filter((x) => x !== optionId) : [...old, optionId]));
    };

    const vote = async () => {
        setError("");
        try {
            if (poll.pollType === "RATING") {
                const list = Object.entries(ratings).map(([optionId, rating]) => ({ optionId, rating: Number(rating) }));
                await pollApi.vote(poll.id, { ratings: list });
            } else {
                await pollApi.vote(poll.id, { optionIds: picked });
            }
            await loadResults();
            onChanged();
        } catch (e) {
            setError(errorMessage(e));
        }
    };

    const close = async () => {
        setError("");
        try {
            await pollApi.close(poll.id);
            onChanged();
        } catch (e) {
            setError(errorMessage(e));
        }
    };

    const deletePoll = async () => {
        if (!isOwner || deleting) return;
        if (!window.confirm("Delete this poll? Its associated votes and results may be permanently removed.")) return;

        setError("");
        setDeleting(true);
        try {
            await pollApi.delete(poll.id);
            onDeleted(poll.id);
        } catch (e) {
            setError(errorMessage(e));
        } finally {
            setDeleting(false);
        }
    };

    const canVote = !closed && !poll.hasVoted;

    return (
        <div className="rounded-2xl border border-[#e8e4f2] bg-white p-6">
            <div className="flex items-start justify-between gap-3">
                <h3 className="text-lg font-bold">{poll.question}</h3>
                <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${closed ? "bg-gray-100 text-gray-600" : "bg-green-100 text-green-700"}`}>
                    {closed ? "Closed" : "Open"}
                </span>
            </div>

            <p className="mt-2 text-sm text-[#85849c]">
                {poll.decisionTitle} · {poll.totalVoters} voters
            </p>

            {/* Voting */}
            {canVote && (
                <div className="mt-5 space-y-3">
                    {poll.options.map((option) => (
                        <div key={option.id} className="flex items-center justify-between gap-3 rounded-xl bg-[#f7f5ff] px-4 py-3 text-sm">
                            {poll.pollType === "RATING" ? (
                                <>
                                    <span>{option.label}</span>
                                    <select value={ratings[option.id] || ""}
                                            onChange={(e) => setRatings((old) => ({ ...old, [option.id]: e.target.value }))}
                                            className="rounded-lg border bg-white px-2 py-1">
                                        <option value="">Rate</option>
                                        {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}
                                    </select>
                                </>
                            ) : (
                                <label className="flex flex-1 cursor-pointer items-center gap-3">
                                    <input
                                        type={poll.pollType === "SINGLE_CHOICE" ? "radio" : "checkbox"}
                                        name={`poll-${poll.id}`}
                                        checked={picked.includes(option.id)}
                                        onChange={() => toggle(option.id)}
                                        className="accent-[#6957e8]"
                                    />
                                    {option.label}
                                </label>
                            )}
                        </div>
                    ))}
                    <button onClick={vote} disabled={deleting} className="rounded-xl bg-[#6957e8] px-5 py-3 font-semibold text-white">
                        Submit vote
                    </button>
                </div>
            )}

            {/* Results */}
            {results && (
                <div className="mt-5 space-y-4">
                    {poll.hasVoted && <p className="text-xs font-semibold text-[#6957e8]">You have voted. Live results:</p>}
                    {results.options.map((o) => (
                        <div key={o.optionId}>
                            <div className="flex justify-between text-sm">
                                <span>{o.label}</span>
                                <b>
                                    {poll.pollType === "RATING"
                                        ? `avg ${o.averageRating ?? "-"} (${o.voteCount})`
                                        : `${o.voteCount} (${o.percentage}%)`}
                                </b>
                            </div>
                            <div className="mt-1 h-2 rounded-full bg-[#ebe8f4]">
                                <div className="h-2 rounded-full bg-[#6957e8]"
                                     style={{ width: `${poll.pollType === "RATING" ? ((o.averageRating || 0) / 5) * 100 : o.percentage}%` }} />
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {error && <p className="mt-4 text-sm text-red-600">{error}</p>}

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#eeeaf5] pt-4">
                <span className="text-xs text-[#85849c]">
                    {POLL_TYPES.find(([value]) => value === poll.pollType)?.[1]}
                    {poll.anonymous ? " · anonymous" : ""}
                </span>
                {isOwner && (
                    <div className="flex flex-wrap items-center gap-3">
                        {!closed && (
                            <button type="button" onClick={close} disabled={deleting}
                                    className="text-sm font-semibold text-red-500 hover:underline disabled:opacity-50">
                                Close poll
                            </button>
                        )}
                        <button type="button" onClick={deletePoll} disabled={deleting}
                                className="rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50">
                            {deleting ? "Deleting..." : "Delete poll"}
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}

export default function Polls() {
    // Open with the last loaded polls at once (if any) and refresh them in the background.
    const cachedPage = getCached("polls-page");
    const [polls, setPolls] = useState(cachedPage?.polls || []);
    const [decisions, setDecisions] = useState(cachedPage?.decisions || []);
    const [loading, setLoading] = useState(!cachedPage);
    const [showForm, setShowForm] = useState(false);

    const [decisionId, setDecisionId] = useState("");
    const [question, setQuestion] = useState("");
    const [options, setOptions] = useState(["", ""]);
    const [pollType, setPollType] = useState("SINGLE_CHOICE");
    const [closingDate, setClosingDate] = useState("");
    const [anonymous, setAnonymous] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [creating, setCreating] = useState(false); // stops a double click from creating the poll twice

    const load = useCallback(async () => {
        try {
            const page = await fetchPollsPage();
            setCached("polls-page", page);
            setDecisions(page.decisions);
            setPolls(page.polls);
        } catch (e) {
            setError(errorMessage(e));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- loading data from the backend on page open
        load();
    }, [load]);

    const handleDeleted = (pollId) => {
        const remaining = polls.filter((p) => p.id !== pollId);
        setPolls(remaining);
        setCached("polls-page", { decisions, polls: remaining });
        setCached(`results:${pollId}`, null);
        setMessage("Poll deleted successfully!");
        setError("");
        load();
    };

    const active = decisions.filter((d) => d.status === "ACTIVE");

    const addOption = () => setOptions([...options, ""]);
    const updateOption = (index, value) => setOptions(options.map((o, i) => (i === index ? value : o)));
    const removeOption = (index) => options.length > 2 && setOptions(options.filter((_, i) => i !== index));

    const createPoll = async (e) => {
        e.preventDefault();
        if (creating) return;
        setError("");
        setMessage("");

        const labels = options.map((o) => o.trim()).filter(Boolean);
        if (labels.length < 2) {
            setError("Please enter at least two poll options.");
            return;
        }

        setCreating(true);
        try {
            await pollApi.create(decisionId, {
                question: question.trim(),
                pollType,
                anonymous,
                closesAt: closingDate ? `${closingDate}T23:59:00` : null,
                optionLabels: labels,
            });
            setQuestion("");
            setOptions(["", ""]);
            setPollType("SINGLE_CHOICE");
            setClosingDate("");
            setAnonymous(false);
            setShowForm(false);
            setMessage("Poll created successfully!");
            await load();
        } catch (err) {
            setError(errorMessage(err));
        } finally {
            setCreating(false);
        }
    };

    return (
        <WorkspaceLayout>
            <div className="mx-auto max-w-7xl">
                <header className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
                    <div>
                        <p className="text-sm text-[#8d89a5]">WORKSPACE / POLLS</p>
                        <h1 className="mt-2 text-4xl font-semibold">Polls</h1>
                        <p className="mt-3 text-[#85849c]">Create polls, collect votes and understand community opinions.</p>
                    </div>
                    <button
                        onClick={() => {
                            setShowForm(!showForm);
                            setMessage("");
                            setError("");
                            if (!decisionId && active.length > 0) setDecisionId(active[0].id);
                        }}
                        className="inline-flex items-center self-start rounded-xl bg-[#6957e8] px-6 py-3.5 font-semibold text-white hover:bg-[#5846d4]"
                    >
                        + Create Poll
                    </button>
                </header>

                <section className="mt-8 grid gap-5 sm:grid-cols-3">
                    {[
                        { title: "Total Polls", value: polls.length },
                        { title: "Open Polls", value: polls.filter((p) => p.status === "OPEN").length },
                        { title: "Total Voters", value: polls.reduce((sum, p) => sum + p.totalVoters, 0) },
                    ].map((stat) => (
                        <div key={stat.title} className="rounded-2xl border border-[#e8e4f2] bg-white p-6">
                            <p className="text-sm text-[#85849c]">{stat.title}</p>
                            <h2 className="mt-3 text-3xl font-bold">{stat.value}</h2>
                        </div>
                    ))}
                </section>

                {showForm && (
                    <section className="mt-8 rounded-2xl border border-[#e8e4f2] bg-white p-6 md:p-8">
                        <div className="flex items-center justify-between">
                            <h2 className="text-2xl font-bold">Create a new poll</h2>
                            <button onClick={() => setShowForm(false)} className="text-xl text-[#85849c]" aria-label="Close poll form">✕</button>
                        </div>

                        {active.length === 0 ? (
                            <p className="mt-6 text-[#85849c]">
                                You need an Active decision first. Create a decision board (with Publish ticked) and come back.
                            </p>
                        ) : (
                            <form onSubmit={createPoll} className="mt-7 space-y-6">
                                <div>
                                    <label className="mb-2 block font-semibold">Decision</label>
                                    <select value={decisionId} onChange={(e) => setDecisionId(e.target.value)} required
                                            className="w-full rounded-xl border border-[#ddd8eb] bg-white px-4 py-4">
                                        {active.map((d) => <option key={d.id} value={d.id}>{d.title}</option>)}
                                    </select>
                                </div>

                                <div>
                                    <label className="mb-2 block font-semibold">Poll question</label>
                                    <input type="text" value={question} onChange={(e) => setQuestion(e.target.value)}
                                           placeholder="e.g. Which technology should we use?" required
                                           className="w-full rounded-xl border border-[#ddd8eb] px-4 py-4 outline-none focus:border-[#6957e8]" />
                                </div>

                                <div>
                                    <label className="mb-3 block font-semibold">Poll options</label>
                                    <div className="space-y-3">
                                        {options.map((option, index) => (
                                            <div key={index} className="flex gap-3">
                                                <input type="text" value={option} onChange={(e) => updateOption(index, e.target.value)}
                                                       placeholder={`Option ${index + 1}`} required
                                                       className="min-w-0 flex-1 rounded-xl border border-[#ddd8eb] px-4 py-3 outline-none focus:border-[#6957e8]" />
                                                {options.length > 2 && (
                                                    <button type="button" onClick={() => removeOption(index)}
                                                            className="rounded-xl border border-red-200 px-4 text-red-500">Remove</button>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                    <button type="button" onClick={addOption}
                                            className="mt-4 rounded-xl border border-[#ddd8eb] px-5 py-3 font-semibold text-[#6957e8] hover:bg-[#f5f3fc]">
                                        + Add another option
                                    </button>
                                </div>

                                <div className="grid gap-5 md:grid-cols-2">
                                    <div>
                                        <label className="mb-2 block font-semibold">Poll type</label>
                                        <select value={pollType} onChange={(e) => setPollType(e.target.value)}
                                                className="w-full rounded-xl border border-[#ddd8eb] bg-white px-4 py-4">
                                            {POLL_TYPES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="mb-2 block font-semibold">Poll closing date</label>
                                        <input type="date" value={closingDate} min={new Date().toISOString().split("T")[0]}
                                               onChange={(e) => setClosingDate(e.target.value)}
                                               className="w-full rounded-xl border border-[#ddd8eb] bg-white px-4 py-4" />
                                    </div>
                                </div>

                                <label className="flex items-center gap-3 text-sm text-[#77748d]">
                                    <input type="checkbox" checked={anonymous} onChange={(e) => setAnonymous(e.target.checked)} className="accent-[#6957e8]" />
                                    Anonymous poll (voter names are not stored with the vote)
                                </label>

                                <div className="flex flex-wrap gap-3">
                                    <button type="submit" disabled={creating} className="rounded-xl bg-[#6957e8] px-7 py-3 font-semibold text-white hover:bg-[#5846d4] disabled:opacity-60">{creating ? "Publishing..." : "Publish Poll"}</button>
                                    <button type="button" onClick={() => setShowForm(false)} className="rounded-xl border border-[#ddd8eb] px-7 py-3 font-semibold">Cancel</button>
                                </div>
                            </form>
                        )}
                    </section>
                )}

                {message && <p className="mt-5 text-sm font-medium text-[#6957e8]">{message}</p>}
                {error && <p className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-600">{error}</p>}

                <section className="mt-10">
                    <div className="mb-5">
                        <h2 className="text-2xl font-bold">All Polls</h2>
                        <p className="mt-1 text-sm text-[#85849c]">Vote, close, delete and monitor your polls.</p>
                    </div>

                    {loading && (
                        <div className="animate-pulse space-y-4" aria-label="Loading polls">
                            {[0, 1, 2].map((i) => <div key={i} className="h-40 rounded-3xl border bg-white" />)}
                        </div>
                    )}
                    {!loading && polls.length === 0 && <p className="text-[#85849c]">No polls yet. Click "+ Create Poll" to add one.</p>}

                    <div className="grid gap-5 lg:grid-cols-2">
                        {polls.map((poll) => <PollCard key={poll.id} poll={poll} onChanged={load} onDeleted={handleDeleted} />)}
                    </div>
                </section>
            </div>
        </WorkspaceLayout>
    );
}