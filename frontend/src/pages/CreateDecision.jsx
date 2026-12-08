import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import WorkspaceLayout from "../components/WorkspaceLayout";
import { CATEGORIES, categoryLabel, decisionApi } from "../api";
import { errorMessage } from "../api/client";
import { useMyCommunities } from "../hooks/useMyCommunities";

const inputClass =
    "w-full rounded-xl border border-[#e5e1f0] bg-white px-4 py-3 outline-none focus:border-[#6957e8] focus:ring-2 focus:ring-purple-100";

export default function CreateDecision() {
    const navigate = useNavigate();

    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [category, setCategory] = useState("CAREER");
    const [options, setOptions] = useState(["", ""]);
    const [visibility, setVisibility] = useState("PRIVATE");
    const [communityId, setCommunityId] = useState("");
    const myCommunities = useMyCommunities();
    const [publish, setPublish] = useState(true);
    const [loading, setLoading] = useState(false);
    const [step, setStep] = useState("");
    const [error, setError] = useState("");

    const selectedCommunity = communityId; // no default: the person must choose one
    const filledOptions = options.map((o) => o.trim()).filter(Boolean);

    const updateOption = (index, value) => setOptions(options.map((o, i) => (i === index ? value : o)));
    const removeOption = (index) => options.length > 2 && setOptions(options.filter((_, i) => i !== index));

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        if (!title.trim()) return setError("Please enter a decision title.");
        if (filledOptions.length < 2) return setError("Please add at least two options.");
        if (visibility === "COMMUNITY" && !selectedCommunity) return setError("Please choose a community to share with.");

        setLoading(true);
        let decisionId = null;
        try {
            setStep("Creating your board...");
            const decision = await decisionApi.create({
                title: title.trim(),
                description: description.trim(),
                category,
                visibility,
                ...(visibility === "COMMUNITY" ? { communityId: selectedCommunity } : {}),
            });
            decisionId = decision.id;

            for (let i = 0; i < filledOptions.length; i++) {
                setStep(`Adding option ${i + 1} of ${filledOptions.length}...`);
                await decisionApi.addOption(decision.id, filledOptions[i]);
            }

            if (publish) {
                setStep("Publishing...");
                await decisionApi.setStatus(decision.id, "ACTIVE");
            }

            navigate(`/decisions/${decision.id}`, { state: { created: true, published: publish } });
        } catch (err) {
            // If the board was already created, take the user to it so nothing is lost.
            if (decisionId) {
                navigate(`/decisions/${decisionId}`, {
                    state: { warning: "The board was created, but a step failed: " + errorMessage(err) },
                });
            } else {
                setError(errorMessage(err));
            }
        } finally {
            setLoading(false);
            setStep("");
        }
    };

    return (
        <WorkspaceLayout>
            <header>
                <p className="text-sm font-bold tracking-widest text-[#6957e8]">CREATE NEW BOARD</p>
                <h1 className="mt-2 text-3xl font-semibold">Create a decision board</h1>
                <p className="mt-2 text-[#85849c]">Add your options, then publish so people can compare and vote.</p>
            </header>

            <form onSubmit={handleSubmit} className="mt-8 grid items-start gap-6 xl:grid-cols-[1fr_340px]">

                {/* Left: the form */}
                <div className="space-y-6">
                    <section className="rounded-2xl border bg-white p-6 md:p-7">
                        <h2 className="text-lg font-bold">1. Basic information</h2>

                        <div className="mt-5 space-y-5">
                            <div>
                                <label className="mb-2 block text-sm font-semibold">Decision title *</label>
                                <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={150}
                                       placeholder="e.g. Which laptop should I buy?" className={inputClass} />
                            </div>

                            <div>
                                <label className="mb-2 block text-sm font-semibold">Description</label>
                                <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows="3"
                                          placeholder="Explain what you need help deciding..." className={`${inputClass} resize-none`} />
                            </div>

                            <div>
                                <label className="mb-2 block text-sm font-semibold">Category *</label>
                                <div className="flex flex-wrap gap-2">
                                    {CATEGORIES.map((c) => (
                                        <button key={c.value} type="button" onClick={() => setCategory(c.value)}
                                                className={`rounded-full border px-4 py-2 text-sm font-medium transition ${
                                                    category === c.value
                                                        ? "border-[#6957e8] bg-[#6957e8] text-white"
                                                        : "bg-white text-[#55526b] hover:border-[#6957e8]"
                                                }`}>
                                            {c.label}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </section>

                    <section className="rounded-2xl border bg-white p-6 md:p-7">
                        <h2 className="text-lg font-bold">2. Options</h2>
                        <p className="mt-1 text-sm text-[#85849c]">Add at least two options to compare.</p>

                        <div className="mt-5 space-y-3">
                            {options.map((option, index) => (
                                <div key={index} className="flex items-center gap-3">
                                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#eeeaff] font-bold text-[#6957e8]">
                                        {index + 1}
                                    </span>
                                    <input value={option} onChange={(e) => updateOption(index, e.target.value)} maxLength={150}
                                           placeholder={`Option ${index + 1}`} className={inputClass} />
                                    {options.length > 2 && (
                                        <button type="button" onClick={() => removeOption(index)} aria-label="Remove option"
                                                className="rounded-lg border px-3 py-3 text-sm text-red-500 hover:bg-red-50">✕</button>
                                    )}
                                </div>
                            ))}
                        </div>

                        <button type="button" onClick={() => setOptions([...options, ""])}
                                className="mt-4 rounded-xl border border-[#6957e8] px-5 py-2.5 text-sm font-semibold text-[#6957e8] hover:bg-[#f5f3ff]">
                            + Add another option
                        </button>
                    </section>

                    <section className="rounded-2xl border bg-white p-6 md:p-7">
                        <h2 className="text-lg font-bold">3. Who can see it?</h2>

                        <div className="mt-5 grid gap-3 sm:grid-cols-3">
                            {[
                                ["PRIVATE", "Private", "Only you can see this board."],
                                ["PUBLIC", "Public", "Everyone on DecisionHub can see and vote."],
                                ["COMMUNITY", "Community", "Only members of one of your communities."],
                            ].map(([value, label, hint]) => (
                                <button key={value} type="button" onClick={() => setVisibility(value)}
                                        className={`rounded-xl border p-4 text-left transition ${
                                            visibility === value ? "border-[#6957e8] bg-[#f5f3ff] ring-2 ring-purple-100" : "bg-white hover:border-[#6957e8]"
                                        }`}>
                                    <span className="block font-semibold">{label}</span>
                                    <span className="mt-1 block text-sm text-[#85849c]">{hint}</span>
                                </button>
                            ))}
                        </div>

                        {visibility === "COMMUNITY" && (
                            <div className="mt-4">
                                {myCommunities === null && <p className="text-sm text-[#85849c]">Loading your communities...</p>}
                                {myCommunities && myCommunities.length === 0 && (
                                    <p className="rounded-xl bg-[#fff7e6] p-3 text-sm text-[#a8740a]">
                                        You have not joined any community yet. <Link to="/communities" className="font-semibold underline">Join or create one</Link>, then come back.
                                    </p>
                                )}
                                {myCommunities && myCommunities.length > 0 && (
                                    <>
                                        <label htmlFor="cd-community" className="mb-2 block text-sm font-semibold">Share with</label>
                                        <select id="cd-community" value={selectedCommunity} onChange={(e) => setCommunityId(e.target.value)} className={inputClass}>
                                            <option value="">Choose a community</option>
                                            {myCommunities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                                        </select>
                                    </>
                                )}
                            </div>
                        )}
                    </section>
                </div>

                {/* Right: summary and publish */}
                <aside className="space-y-5 xl:sticky xl:top-8">
                    <div className="rounded-2xl bg-[#100f24] p-6 text-white">
                        <p className="text-xs font-bold tracking-widest text-[#ffba45]">PREVIEW</p>
                        <span className="mt-4 inline-block rounded-lg bg-white/10 px-3 py-1 text-xs font-bold uppercase">
                            {categoryLabel(category)}
                        </span>
                        <h3 className="mt-3 break-words text-xl font-semibold">{title.trim() || "Your decision title"}</h3>
                        <ul className="mt-4 space-y-2 text-sm text-white/80">
                            {filledOptions.length === 0 && <li className="text-white/50">Your options will appear here</li>}
                            {filledOptions.map((o, i) => (
                                <li key={i} className="rounded-lg bg-white/10 px-3 py-2">{o}</li>
                            ))}
                        </ul>
                        <p className="mt-4 text-xs text-white/60">
                            {filledOptions.length} option{filledOptions.length === 1 ? "" : "s"} · {visibility === "PUBLIC" ? "Public" : visibility === "COMMUNITY" ? "Community" : "Private"}
                        </p>
                    </div>

                    <div className="rounded-2xl border bg-white p-6">
                        <label className="flex cursor-pointer items-start gap-3">
                            <input type="checkbox" checked={publish} onChange={(e) => setPublish(e.target.checked)}
                                   className="mt-1 h-4 w-4 accent-[#6957e8]" />
                            <span>
                                <span className="block font-semibold">Publish now</span>
                                <span className="text-sm text-[#85849c]">
                                    A board must be Active before people can vote. Untick to save it as a draft.
                                </span>
                            </span>
                        </label>

                        {error && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}

                        <button type="submit" disabled={loading}
                                className="mt-5 w-full rounded-xl bg-[#6957e8] py-3.5 font-semibold text-white shadow-lg shadow-purple-200 hover:bg-[#5846d4] disabled:opacity-60">
                            {loading ? step || "Saving..." : publish ? "Create and publish" : "Save as draft"}
                        </button>
                        <Link to="/decisions" className="mt-3 block text-center text-sm text-[#85849c] hover:text-[#6957e8]">Cancel</Link>
                    </div>
                </aside>
            </form>
        </WorkspaceLayout>
    );
}
