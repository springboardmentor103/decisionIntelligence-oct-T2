import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import WorkspaceLayout from "../components/WorkspaceLayout";
import Comments from "../components/Comments";
import InviteBox from "../components/InviteBox";
import ShareToCommunity from "../components/ShareToCommunity";
import { categoryLabel, decisionApi, statusLabel } from "../api";
import { errorMessage } from "../api/client";
import { decisionKey, fetchDecisionBundle, getCached, setCached } from "../api/pageData";

/* { optionId: { criterionId: score } } filled from the scores already saved in the database. */
function scoresFrom(comparison) {
    const filled = {};
    (comparison?.options || []).forEach((option) => {
        filled[option.optionId] = {};
        option.scores.forEach((s) => {
            filled[option.optionId][s.criterionId] = s.score;
        });
    });
    return filled;
}

export default function DecisionDetail() {
    const { id } = useParams();
    const navigate = useNavigate();
    const location = useLocation();
    const arrived = location.state || {};

    // Open with the last loaded data at once (if any) and refresh it in the background.
    const cached = getCached(decisionKey(id));
    const [decision, setDecision] = useState(cached?.decision || null);
    const [comparison, setComparison] = useState(cached?.comparison || null);
    const [scores, setScores] = useState(() => scoresFrom(cached?.comparison)); // { optionId: { criterionId: score } }
    const [loading, setLoading] = useState(!cached);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [polls, setPolls] = useState(cached?.polls || []);
    const [editing, setEditing] = useState(false);
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [proCon, setProCon] = useState({}); // { optionId: { kind, content } }

    const load = useCallback(async () => {
        try {
            const bundle = await fetchDecisionBundle(id);
            setCached(decisionKey(id), bundle);
            setDecision(bundle.decision);
            setComparison(bundle.comparison);
            setPolls(bundle.polls);
            setScores(scoresFrom(bundle.comparison));
        } catch (e) {
            setError(errorMessage(e));
        } finally {
            setLoading(false);
        }
    }, [id]);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- loading data from the backend on page open
        load();
    }, [load]);

    const run = async (action, doneText) => {
        setMessage("");
        setError("");
        try {
            await action();
            setMessage(doneText);
            await load();
        } catch (e) {
            setError(errorMessage(e));
        }
    };

    const saveScores = () =>
        run(async () => {
            for (const option of comparison.options) {
                const row = scores[option.optionId] || {};
                const list = Object.entries(row)
                    .filter(([, value]) => value !== "" && value !== undefined && value !== null)
                    .map(([criterionId, value]) => ({ criterionId, score: Number(value) }));
                if (list.length > 0) await decisionApi.saveScores(id, option.optionId, list);
            }
        }, "Scores saved.");

    const startEdit = () => {
        setTitle(decision.title);
        setDescription(decision.description || "");
        setEditing(true);
    };

    const saveEdit = (e) => {
        e.preventDefault();
        run(async () => {
            await decisionApi.update(id, { title: title.trim(), description: description.trim() });
            setEditing(false);
        }, "Decision updated.");
    };

    const toggleSaved = () =>
        run(() => (decision.saved ? decisionApi.unsave(id) : decisionApi.save(id)), decision.saved ? "Removed from saved." : "Saved to your list.");

    const addProCon = (optionId) => {
        const entry = proCon[optionId] || {};
        if (!entry.content?.trim()) return;
        run(async () => {
            await decisionApi.addProCon(id, optionId, entry.kind || "PRO", entry.content.trim());
            setProCon((old) => ({ ...old, [optionId]: { kind: entry.kind || "PRO", content: "" } }));
        }, "Added.");
    };

    const remove = async () => {
        if (!window.confirm("Delete this decision? This cannot be undone.")) return;
        try {
            await decisionApi.remove(id);
            navigate("/decisions");
        } catch (e) {
            setError(errorMessage(e));
        }
    };

    if (loading) {
        return (
            <WorkspaceLayout>
                <div className="animate-pulse" aria-label="Loading decision">
                    <div className="h-8 w-2/3 rounded-xl bg-white" />
                    <div className="mt-4 h-5 w-1/3 rounded-xl bg-white" />
                    <div className="mt-8 grid gap-5 md:grid-cols-2">
                        {[0, 1].map((i) => <div key={i} className="h-56 rounded-3xl border bg-white" />)}
                    </div>
                    <div className="mt-6 h-64 rounded-3xl border bg-white" />
                </div>
            </WorkspaceLayout>
        );
    }

    if (!decision) {
        return (
            <WorkspaceLayout>
                <p className="rounded-xl bg-red-50 p-4 text-sm text-red-600">{error || "Decision not found."}</p>
                <Link to="/decisions" className="mt-4 inline-block text-[#6957e8]">← Back to boards</Link>
            </WorkspaceLayout>
        );
    }

    const hasCriteria = comparison.criteria.length > 0;
    const ranked = [...comparison.options].sort((a, b) => a.rank - b.rank);

    return (
        <WorkspaceLayout>
            <Link to="/decisions" className="text-sm font-semibold text-[#6957e8]">← Back to boards</Link>

            <header className="mt-4 flex flex-wrap items-start justify-between gap-4">
                <div>
                    <span className="rounded-lg bg-[#eeeaff] px-3 py-2 text-xs font-bold uppercase text-[#6957e8]">
                        {categoryLabel(decision.category)}
                    </span>
                    <h1 className="mt-4 text-3xl font-semibold">{decision.title}</h1>
                    {decision.description && <p className="mt-3 max-w-2xl text-[#85849c]">{decision.description}</p>}
                    <p className="mt-3 text-sm text-[#85849c]">
                        Status: <b className={decision.status === "ACTIVE" ? "text-green-600" : ""}>{statusLabel(decision.status)}</b> · {decision.visibility.toLowerCase()} · by{" "}
                        {decision.owner ? "you" : decision.ownerName}
                    </p>
                </div>

                <div className="flex flex-wrap gap-3">
                    <button onClick={toggleSaved} className="rounded-xl border px-5 py-3 font-semibold hover:border-[#6957e8]">
                        {decision.saved ? "★ Saved" : "☆ Save"}
                    </button>
                    {decision.owner && (
                        <>
                        <button onClick={startEdit} className="rounded-xl border px-5 py-3 font-semibold hover:border-[#6957e8]">Edit</button>
                        {decision.status === "DRAFT" && (
                            <button onClick={() => run(() => decisionApi.setStatus(id, "ACTIVE"), "Decision published.")}
                                    className="rounded-xl bg-[#6957e8] px-5 py-3 font-semibold text-white">
                                Publish
                            </button>
                        )}
                        {decision.status === "ACTIVE" && (
                            <button onClick={() => run(() => decisionApi.setStatus(id, "CLOSED"), "Decision closed.")}
                                    className="rounded-xl border px-5 py-3 font-semibold hover:border-[#6957e8]">
                                Close
                            </button>
                        )}
                        <button onClick={remove} className="rounded-xl border border-red-200 px-5 py-3 font-semibold text-red-500">
                            Delete
                        </button>
                        </>
                    )}
                </div>
            </header>

            {editing && (
                <form onSubmit={saveEdit} className="mt-6 space-y-4 rounded-3xl border bg-white p-7">
                    <h2 className="text-xl font-semibold">Edit decision</h2>
                    <input value={title} onChange={(e) => setTitle(e.target.value)} required placeholder="Title"
                           className="w-full rounded-xl border px-4 py-3 outline-none focus:border-[#6957e8]" />
                    <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows="3" placeholder="Description"
                              className="w-full resize-none rounded-xl border px-4 py-3 outline-none focus:border-[#6957e8]" />
                    <div className="flex gap-3">
                        <button className="rounded-xl bg-[#6957e8] px-6 py-3 font-semibold text-white">Save changes</button>
                        <button type="button" onClick={() => setEditing(false)} className="rounded-xl border px-6 py-3 font-semibold">Cancel</button>
                    </div>
                </form>
            )}

            {arrived.created && !message && (
                <p className="mt-5 rounded-xl bg-green-50 p-4 text-sm font-medium text-green-700">
                    {arrived.published
                        ? "Your decision board is published. People can now vote on it."
                        : "Your decision board was saved as a draft. Click Publish when you are ready."}
                </p>
            )}
            {arrived.warning && <p className="mt-5 rounded-xl bg-amber-50 p-4 text-sm text-amber-700">{arrived.warning}</p>}
            {message && <p className="mt-5 rounded-xl bg-purple-50 p-4 text-sm text-[#6957e8]">{message}</p>}
            {error && <p className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-600">{error}</p>}

            {/* Options */}
            <section className="mt-8 rounded-3xl border bg-white p-7">
                <h2 className="text-xl font-semibold">Options</h2>
                <div className="mt-5 flex flex-wrap gap-3">
                    {decision.options.map((option) => (
                        <span key={option.id} className="rounded-xl bg-[#f7f5ff] px-4 py-3 text-sm font-medium">
                            {option.name}
                        </span>
                    ))}
                </div>
            </section>

            {/* Scoring */}
            <section className="mt-6 rounded-3xl border bg-white p-7">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h2 className="text-xl font-semibold">Compare options</h2>
                        <p className="mt-1 text-sm text-[#85849c]">Score each option from 1 to 10 for every factor.</p>
                    </div>
                    {decision.owner && !hasCriteria && (
                        <button onClick={() => run(() => decisionApi.defaultCriteria(id), "Default criteria added.")}
                                className="rounded-xl bg-[#6957e8] px-5 py-3 font-semibold text-white">
                            Add default criteria
                        </button>
                    )}
                </div>

                {!hasCriteria && (
                    <p className="mt-6 text-[#85849c]">No criteria yet. Add the default criteria (Cost, Benefits, Risk, Time, Convenience) to start scoring.</p>
                )}

                {hasCriteria && (
                    <>
                        <div className="mt-6 overflow-x-auto">
                            <table className="w-full min-w-[480px] text-left text-sm">
                                <thead>
                                    <tr className="border-b text-[#85849c]">
                                        <th className="py-3 pr-4">Factor (weight)</th>
                                        {comparison.options.map((o) => <th key={o.optionId} className="py-3 pr-4">{o.name}</th>)}
                                    </tr>
                                </thead>
                                <tbody>
                                    {comparison.criteria.map((c) => (
                                        <tr key={c.id} className="border-b">
                                            <td className="py-3 pr-4 font-medium">{c.name} ({c.weight})</td>
                                            {comparison.options.map((o) => (
                                                <td key={o.optionId} className="py-3 pr-4">
                                                    <input
                                                        type="number" min="1" max="10"
                                                        disabled={!decision.owner}
                                                        value={scores[o.optionId]?.[c.id] ?? ""}
                                                        onChange={(e) =>
                                                            setScores((old) => ({
                                                                ...old,
                                                                [o.optionId]: { ...old[o.optionId], [c.id]: e.target.value },
                                                            }))
                                                        }
                                                        className="w-20 rounded-lg border px-3 py-2 outline-none focus:border-[#6957e8]"
                                                    />
                                                </td>
                                            ))}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        {decision.owner && (
                            <button onClick={saveScores} className="mt-6 rounded-xl bg-[#6957e8] px-6 py-3 font-semibold text-white">
                                Save scores
                            </button>
                        )}
                    </>
                )}
            </section>

            {/* Pros and cons */}
            <section className="mt-6 rounded-3xl border bg-white p-7">
                <h2 className="text-xl font-semibold">Pros and cons</h2>
                <div className="mt-5 grid gap-5 md:grid-cols-2">
                    {comparison.options.map((o) => {
                        const entry = proCon[o.optionId] || { kind: "PRO", content: "" };
                        return (
                            <div key={o.optionId} className="min-w-0 rounded-2xl bg-[#f7f5ff] p-5">
                                <h3 className="font-semibold">{o.name}</h3>
                                {[["Pros", o.pros, "text-green-600"], ["Cons", o.cons, "text-red-500"]].map(([label, list, color]) => (
                                    <div key={label} className="mt-4">
                                        <p className={`text-sm font-bold ${color}`}>{label}</p>
                                        {list.length === 0 && <p className="mt-1 text-sm text-[#85849c]">None yet.</p>}
                                        <ul className="mt-1 space-y-1 text-sm">
                                            {list.map((item) => (
                                                <li key={item.id} className="flex items-start justify-between gap-3">
                                                    <span>• {item.content}</span>
                                                    {decision.owner && (
                                                        <button onClick={() => run(() => decisionApi.removeProCon(id, o.optionId, item.id), "Removed.")}
                                                                className="text-xs text-red-500" aria-label="Remove">✕</button>
                                                    )}
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                ))}
                                {decision.owner && (
                                    <div className="mt-4 flex flex-wrap gap-2">
                                        <select value={entry.kind} onChange={(e) => setProCon((old) => ({ ...old, [o.optionId]: { ...entry, kind: e.target.value } }))}
                                                className="rounded-lg border bg-white px-2 py-2 text-sm">
                                            <option value="PRO">Pro</option>
                                            <option value="CON">Con</option>
                                        </select>
                                        <input value={entry.content} onChange={(e) => setProCon((old) => ({ ...old, [o.optionId]: { ...entry, content: e.target.value } }))}
                                               placeholder="Write a point" className="min-w-0 flex-[1_1_8rem] rounded-lg border bg-white px-3 py-2 text-sm outline-none focus:border-[#6957e8]" />
                                        <button onClick={() => addProCon(o.optionId)} className="rounded-lg bg-[#6957e8] px-4 py-2 text-sm font-semibold text-white">Add</button>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            </section>

            {/* Polls on this decision */}
            <section className="mt-6 rounded-3xl border bg-white p-7">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-xl font-semibold">Polls on this decision</h2>
                    <Link to="/polls" className="text-sm font-semibold text-[#6957e8]">Vote or create a poll →</Link>
                </div>
                {polls.length === 0 && <p className="mt-4 text-[#85849c]">No polls yet.</p>}
                <ul className="mt-4 divide-y">
                    {polls.map((poll) => (
                        <li key={poll.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                            <span className="font-medium">{poll.question}</span>
                            <span className="text-sm text-[#85849c]">
                                {statusLabel(poll.status)} · {poll.totalVoters} voter{poll.totalVoters === 1 ? "" : "s"}{poll.hasVoted ? " · you voted" : ""}
                            </span>
                        </li>
                    ))}
                </ul>
            </section>

            {decision.owner && <ShareToCommunity decision={decision} onChanged={load} />}

            {decision.owner && <InviteBox kind="decision" targetId={id} />}

            {/* Discussion forum (Milestone 3) */}
            <Comments decisionId={id} options={decision.options} />

            {/* Ranking */}
            {hasCriteria && (
                <section className="mt-6 rounded-3xl bg-[#100f24] p-7 text-white">
                    <h2 className="text-xl font-semibold">Ranking</h2>
                    <div className="mt-6 space-y-5">
                        {ranked.map((o) => (
                            <div key={o.optionId}>
                                <div className="flex justify-between text-sm">
                                    <span>
                                        #{o.rank} {o.name}
                                        {comparison.winnerOptionId === o.optionId && " 🏆"}
                                    </span>
                                    <b>{o.totalScore} / {o.maxScore} ({o.scorePercent}%)</b>
                                </div>
                                <div className="mt-2 h-2 rounded-full bg-[#302d50]">
                                    <div className="h-2 rounded-full bg-[#ffba45]" style={{ width: `${o.scorePercent}%` }} />
                                </div>
                            </div>
                        ))}
                    </div>
                    <p className="mt-6 text-xs text-white/60">Total = sum of (score × weight). The highest total wins.</p>
                </section>
            )}
        </WorkspaceLayout>
    );
}
