import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import WorkspaceLayout from "../components/WorkspaceLayout";
import { decisionApi } from "../api";
import { errorMessage } from "../api/client";

const emptyForm = { name: "", description: "", estimatedCost: "", benefits: "", risks: "", timeRequired: "" };
const FIELDS = [
    ["name", "Option name", "e.g. MBA", true],
    ["description", "Description", "Short description"],
    ["estimatedCost", "Estimated cost (number)", "e.g. 500000"],
    ["benefits", "Main benefit", "e.g. Career growth"],
    ["risks", "Main risk", "e.g. High fees"],
    ["timeRequired", "Time required", "e.g. 2 years"],
];

const money = (v) => (v === null || v === undefined || v === "" ? "Not specified" : `₹${Number(v).toLocaleString("en-IN")}`);

/* Side-by-side comparison of the options of one of YOUR decisions. Everything here is saved in the database. */
export default function CompareOptions() {
    const [params, setParams] = useSearchParams();
    const [decisions, setDecisions] = useState(null);
    const [decisionId, setDecisionId] = useState(params.get("decision") || "");
    const [decision, setDecision] = useState(null);
    const [comparison, setComparison] = useState(null);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [form, setForm] = useState(emptyForm);
    const [draft, setDraft] = useState({}); // new pro/con text per option and kind

    useEffect(() => {
        decisionApi.list({ scope: "mine" })
            .then((list) => {
                setDecisions(list);
                setDecisionId((current) => current || list[0]?.id || "");
            })
            .catch((e) => {
                setError(errorMessage(e));
                setDecisions([]);
            });
    }, []);

    const load = useCallback(async (id) => {
        if (!id) return;
        setLoading(true);
        try {
            const [d, c] = await Promise.all([decisionApi.get(id), decisionApi.comparison(id)]);
            setDecision(d);
            setComparison(c);
            setError("");
        } catch (e) {
            setError(errorMessage(e));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- loading data from the backend when the decision changes
        load(decisionId);
    }, [decisionId, load]);

    const choose = (id) => {
        setDecisionId(id);
        setParams(id ? { decision: id } : {});
        setShowForm(false);
    };

    const run = async (action) => {
        setError("");
        try {
            await action();
            await load(decisionId);
            return true;
        } catch (e) {
            setError(errorMessage(e));
            return false;
        }
    };

    const owner = Boolean(decision?.owner);
    const byId = Object.fromEntries((comparison?.options || []).map((o) => [o.optionId, o]));

    const openAdd = () => {
        setEditingId(null);
        setForm(emptyForm);
        setShowForm(true);
    };
    const openEdit = (o) => {
        setEditingId(o.id);
        setForm({
            name: o.name || "", description: o.description || "", estimatedCost: o.estimatedCost ?? "",
            benefits: o.benefits || "", risks: o.risks || "", timeRequired: o.timeRequired || "",
        });
        setShowForm(true);
    };

    const submit = async (e) => {
        e.preventDefault();
        const body = {
            name: form.name.trim(),
            description: form.description.trim() || null,
            estimatedCost: form.estimatedCost === "" ? null : Number(form.estimatedCost),
            benefits: form.benefits.trim() || null,
            risks: form.risks.trim() || null,
            timeRequired: form.timeRequired.trim() || null,
        };
        const ok = await run(() => (editingId ? decisionApi.updateOption(decisionId, editingId, body) : decisionApi.addOptionFull(decisionId, body)));
        if (ok) {
            setShowForm(false);
            setEditingId(null);
            setForm(emptyForm);
        }
    };

    const remove = (o) => {
        if ((decision?.options || []).length <= 1) {
            setError("At least one option is required.");
            return;
        }
        if (window.confirm(`Delete the option "${o.name}"?`)) run(() => decisionApi.removeOption(decisionId, o.id));
    };

    const addProCon = async (optionId, kind) => {
        const key = `${optionId}:${kind}`;
        const text = (draft[key] || "").trim();
        if (!text) return;
        const ok = await run(() => decisionApi.addProCon(decisionId, optionId, kind, text));
        if (ok) setDraft((d) => ({ ...d, [key]: "" }));
    };

    const options = decision?.options || [];

    return (
        <WorkspaceLayout>
            <div className="mx-auto w-full max-w-7xl min-w-0">
                <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold text-[#111126]">Compare Options</h1>
                        <p className="mt-1 text-sm text-gray-500">Compare the options of one of your decisions side by side.</p>
                    </div>
                    {owner && (
                        <button onClick={openAdd}
                                className="rounded-xl bg-[#6957e8] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#5745d0]">
                            + Add Option
                        </button>
                    )}
                </div>

                {decisions === null && <p className="text-sm text-gray-500">Loading your decisions...</p>}

                {decisions && decisions.length === 0 && (
                    <div className="rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center">
                        <p className="text-sm text-gray-500">You have no decisions yet. Create one first, then compare its options here.</p>
                        <Link to="/create-decision" className="mt-4 inline-block rounded-xl bg-[#6957e8] px-5 py-2.5 text-sm font-semibold text-white">
                            Create a decision board
                        </Link>
                    </div>
                )}

                {decisions && decisions.length > 0 && (
                    <div className="mb-5 flex flex-wrap items-center gap-3">
                        <label htmlFor="cmp-decision" className="text-sm font-medium text-gray-700">Decision</label>
                        <select id="cmp-decision" value={decisionId} onChange={(e) => choose(e.target.value)}
                                className="min-w-0 max-w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#6957e8]">
                            {decisions.map((d) => <option key={d.id} value={d.id}>{d.title}</option>)}
                        </select>
                        {decision && (
                            <Link to={`/decisions/${decision.id}`} className="text-sm font-semibold text-[#6957e8]">
                                Score and vote on this decision →
                            </Link>
                        )}
                    </div>
                )}

                {error && <p role="alert" className="mb-4 rounded-xl bg-red-50 p-4 text-sm text-red-600">{error}</p>}

                {showForm && (
                    <form onSubmit={submit} className="mb-6 rounded-xl border border-gray-200 bg-white p-5">
                        <h2 className="mb-4 text-lg font-semibold text-[#111126]">{editingId ? "Edit Option" : "New Option"}</h2>
                        <div className="grid gap-4 sm:grid-cols-2">
                            {FIELDS.map(([name, label, placeholder, required]) => (
                                <label key={name} className="text-sm font-medium text-gray-700">
                                    {label}
                                    <input required={Boolean(required)} name={name} value={form[name]}
                                           type={name === "estimatedCost" ? "number" : "text"} min={name === "estimatedCost" ? "0" : undefined}
                                           onChange={(e) => setForm({ ...form, [name]: e.target.value })} placeholder={placeholder}
                                           className="mt-1.5 w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-[#6957e8]" />
                                </label>
                            ))}
                        </div>
                        <div className="mt-4 flex justify-end gap-2">
                            <button type="button" onClick={() => setShowForm(false)}
                                    className="rounded-lg border border-gray-200 px-4 py-2 text-sm text-gray-600">Cancel</button>
                            <button type="submit" className="rounded-lg bg-[#6957e8] px-4 py-2 text-sm font-semibold text-white">
                                {editingId ? "Save Changes" : "Add Option"}
                            </button>
                        </div>
                    </form>
                )}

                {loading && !decision && <p className="text-sm text-gray-500">Loading options...</p>}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {options.map((o) => {
                        const cmp = byId[o.id];
                        const pros = cmp?.pros || [];
                        const cons = cmp?.cons || [];
                        const winner = comparison?.winnerOptionId === o.id;
                        return (
                            <div key={o.id} className={`flex min-w-0 flex-col rounded-xl border bg-white p-5 transition hover:shadow-md ${winner ? "border-[#ffba45]" : "border-gray-200 hover:border-purple-200"}`}>
                                <div className="flex items-start justify-between gap-2">
                                    <h2 className="break-words text-lg font-bold text-[#111126]">{o.name}{winner && " 🏆"}</h2>
                                    {cmp && cmp.scoredCriteria > 0 && (
                                        <span className="shrink-0 rounded-full bg-[#eeeaff] px-2.5 py-1 text-xs font-medium text-[#6957e8]">
                                            {cmp.scorePercent}% · #{cmp.rank}
                                        </span>
                                    )}
                                </div>

                                {o.description && <p className="mt-2 line-clamp-3 text-sm text-gray-500">{o.description}</p>}

                                <div className="my-4 grid grid-cols-2 gap-3 rounded-lg bg-[#f8f7fc] p-3">
                                    <div>
                                        <p className="text-xs text-gray-500">Estimated Cost</p>
                                        <p className="mt-1 break-words text-sm font-semibold text-[#111126]">{money(o.estimatedCost)}</p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-gray-500">Time Required</p>
                                        <p className="mt-1 break-words text-sm font-semibold text-[#111126]">{o.timeRequired || "Not specified"}</p>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <p className="text-xs text-gray-500">Main Benefit</p>
                                        <p className="mt-1 break-words text-sm font-medium text-[#6957e8]">{o.benefits || "Not specified"}</p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-gray-500">Main Risk</p>
                                        <p className="mt-1 break-words text-sm font-medium text-red-600">{o.risks || "Not specified"}</p>
                                    </div>
                                </div>

                                <div className="my-4 grid grid-cols-2 gap-3">
                                    {[["PRO", "Pros", pros, "text-green-700", "text-green-600", "✓"], ["CON", "Cons", cons, "text-red-600", "text-red-500", "×"]].map(
                                        ([kind, label, items, head, mark, sign]) => (
                                            <div key={kind}>
                                                <p className={`mb-2 text-xs font-semibold ${head}`}>{label}</p>
                                                <ul className="space-y-1.5">
                                                    {items.map((item) => (
                                                        <li key={item.id} className="flex gap-1.5 text-xs text-gray-600">
                                                            <span className={mark}>{sign}</span>
                                                            <span className="min-w-0 flex-1 break-words">{item.content}</span>
                                                            {owner && (
                                                                <button type="button" aria-label={`Remove ${item.content}`}
                                                                        onClick={() => run(() => decisionApi.removeProCon(decisionId, o.id, item.id))}
                                                                        className="text-gray-300 hover:text-red-500">✕</button>
                                                            )}
                                                        </li>
                                                    ))}
                                                    {items.length === 0 && <li className="text-xs text-gray-400">None yet</li>}
                                                </ul>
                                                {owner && (
                                                    <input value={draft[`${o.id}:${kind}`] || ""} maxLength={500}
                                                           onChange={(e) => setDraft({ ...draft, [`${o.id}:${kind}`]: e.target.value })}
                                                           onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addProCon(o.id, kind); } }}
                                                           placeholder={`Add ${kind === "PRO" ? "a pro" : "a con"} + Enter`} aria-label={`Add ${label}`}
                                                           className="mt-2 w-full rounded-lg border border-gray-200 px-2 py-1.5 text-xs outline-none focus:border-[#6957e8]" />
                                                )}
                                            </div>
                                        )
                                    )}
                                </div>

                                {owner && (
                                    <div className="mt-auto flex gap-2 border-t border-gray-100 pt-3">
                                        <button onClick={() => openEdit(o)}
                                                className="flex-1 rounded-lg border border-purple-200 py-2 text-xs font-semibold text-[#6957e8] transition hover:bg-purple-50">Edit</button>
                                        <button onClick={() => remove(o)}
                                                className="flex-1 rounded-lg border border-red-200 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50">Delete</button>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>

                {decision && options.length === 0 && !loading && (
                    <div className="rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center">
                        <p className="text-sm text-gray-500">This decision has no options yet. Click Add Option to get started.</p>
                    </div>
                )}
            </div>
        </WorkspaceLayout>
    );
}
