import { useEffect, useState } from "react";
import { getCached, prefetchCommunity, setCached, warmOn } from "../api/pageData";
import { Link } from "react-router-dom";
import WorkspaceLayout from "../components/WorkspaceLayout";
import { CATEGORIES, categoryLabel, communityApi } from "../api";
import { errorMessage, session } from "../api/client";

const ROLE_LABEL = { ADMIN: "Admin", MODERATOR: "Moderator", MEMBER: "Member" };

const initials = (name = "") =>
    name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("") || "?";

const ArrowIcon = () => (
    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2"
         strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 8h10M9 4l4 4-4 4" />
    </svg>
);

export default function Communities() {
    // Open with the last loaded list at once (if any) and refresh it in the background.
    const [communities, setCommunities] = useState(() => getCached("communities") || []);
    const [category, setCategory] = useState("ALL");
    const [loading, setLoading] = useState(() => !getCached("communities"));
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    const [showForm, setShowForm] = useState(false);
    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [newCategory, setNewCategory] = useState("TECHNOLOGY");
    const [isPrivate, setIsPrivate] = useState(false);

    const me = session.user();

    const load = () =>
        communityApi
            .list()
            .then((list) => {
                setCached("communities", list);
                setCommunities(list);
            })
            .catch((e) => setError(errorMessage(e)))
            .finally(() => setLoading(false));

    useEffect(() => {
        load();
    }, []);

    const create = async (e) => {
        e.preventDefault();
        setError("");
        try {
            await communityApi.create({
                name: name.trim(),
                description: description.trim(),
                category: newCategory,
                privateCommunity: isPrivate,
            });
            setName("");
            setDescription("");
            setShowForm(false);
            setMessage("Community created.");
            await load();
        } catch (err) {
            setError(errorMessage(err));
        }
    };

    const toggle = async (community) => {
        // Leaving is easy to hit by accident, so ask first. Joining needs no confirmation.
        if (community.myRole && !window.confirm(`Leave "${community.name}"?`)) return;
        setError("");
        setMessage("");
        try {
            if (community.myRole) await communityApi.leave(community.id);
            else await communityApi.join(community.id);
            await load();
        } catch (err) {
            setError(errorMessage(err));
        }
    };

    const visible = category === "ALL" ? communities : communities.filter((item) => item.category === category);
    const categoryName = category === "ALL" ? "" : categoryLabel(category);

    return (
        <WorkspaceLayout>
            <header className="flex flex-wrap justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-semibold">Communities</h1>
                    <p className="mt-3 text-[#85849c]">Join groups by category and get advice from people who have been there.</p>
                </div>
                <button onClick={() => setShowForm(!showForm)} className="inline-flex items-center self-start rounded-xl bg-[#6957e8] px-6 py-3.5 font-semibold text-white hover:bg-[#5846d4]">
                    + Create community
                </button>
            </header>

            {showForm && (
                <form onSubmit={create} className="mt-8 space-y-5 rounded-3xl border bg-white p-7">
                    <h2 className="text-xl font-semibold">New community</h2>
                    <input value={name} onChange={(e) => setName(e.target.value)} required placeholder="Community name"
                           className="w-full rounded-xl border px-4 py-3 outline-none focus:border-[#6957e8]" />
                    <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows="3" placeholder="What is this community about?"
                              className="w-full resize-none rounded-xl border px-4 py-3 outline-none focus:border-[#6957e8]" />
                    <select value={newCategory} onChange={(e) => setNewCategory(e.target.value)}
                            className="w-full rounded-xl border bg-white px-4 py-3">
                        {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                    </select>
                    <label className="flex items-center gap-3 text-sm text-[#77748d]">
                        <input type="checkbox" checked={isPrivate} onChange={(e) => setIsPrivate(e.target.checked)} className="accent-[#6957e8]" />
                        Private community
                    </label>
                    <button className="rounded-xl bg-[#6957e8] px-6 py-3 font-semibold text-white">Create</button>
                </form>
            )}

            {message && <p className="mt-5 rounded-xl bg-purple-50 p-4 text-sm text-[#6957e8]">{message}</p>}
            {error && <p className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-600">{error}</p>}

            <div className="mt-8 flex flex-wrap gap-3">
                {[{ value: "ALL", label: "All" }, ...CATEGORIES].map((item) => (
                    <button key={item.value} onClick={() => setCategory(item.value)}
                            aria-pressed={category === item.value}
                            className={`rounded-full border px-5 py-3 ${category === item.value ? "bg-[#6957e8] text-white" : "bg-white"}`}>
                        {item.label}
                    </button>
                ))}
            </div>

            {loading && (
                <div className="mt-8 grid animate-pulse gap-5 grid-cols-[repeat(auto-fill,minmax(290px,1fr))]" aria-label="Loading communities">
                    {[0, 1, 2].map((i) => <div key={i} className="h-56 rounded-3xl border bg-white" />)}
                </div>
            )}

            {!loading && visible.length === 0 && (
                <div className="mt-8 rounded-3xl border border-dashed bg-white p-10 text-center">
                    <p className="font-semibold">
                        {categoryName ? `No ${categoryName} communities yet` : "No communities yet"}
                    </p>
                    <p className="mt-2 text-sm text-[#85849c]">Start one and invite people to join.</p>
                    <button
                        onClick={() => {
                            if (categoryName) setNewCategory(category);
                            setShowForm(true);
                            window.scrollTo({ top: 0, behavior: "smooth" });
                        }}
                        className="mt-5 rounded-xl bg-[#6957e8] px-5 py-3 font-semibold text-white hover:bg-[#5846d4]">
                        + Create community
                    </button>
                </div>
            )}

            <div className="mt-6 grid gap-5 grid-cols-[repeat(auto-fill,minmax(290px,1fr))]">
                {visible.map((item) => {
                    const joined = Boolean(item.myRole);
                    const isCreator = item.creatorId != null && item.creatorId === me?.id;
                    const prefetch = warmOn(() => prefetchCommunity(item.id));
                    return (
                        <article key={item.id}
                                 className="group relative flex flex-col rounded-3xl border bg-white p-7 transition hover:-translate-y-0.5 hover:border-[#d9d3fb] hover:shadow-lg hover:shadow-[#6957e8]/10">
                            <div className="flex items-start justify-between gap-3">
                                <span className="rounded-lg bg-[#eeeaff] px-3 py-2 text-xs font-bold uppercase text-[#6957e8]">
                                    {categoryLabel(item.category)}
                                </span>
                                {joined && (
                                    <span className="rounded-full bg-[#100f24] px-3 py-1 text-xs font-semibold text-white">
                                        {ROLE_LABEL[item.myRole] || item.myRole}
                                    </span>
                                )}
                            </div>

                            <div className="mt-6 flex items-center gap-3">
                                <span aria-hidden="true"
                                      className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#eeeaff] text-sm font-bold text-[#6957e8]">
                                    {initials(item.name)}
                                </span>
                                <h2 className="text-xl font-semibold leading-snug">
                                    {/* The ::after layer stretches this link over the whole card, so the card is clickable. */}
                                    <Link to={`/communities/${item.id}`} {...prefetch}
                                          className="after:absolute after:inset-0 after:rounded-3xl group-hover:text-[#6957e8]">
                                        {item.name}
                                    </Link>
                                </h2>
                            </div>

                            {item.description && (
                                <p className="mt-3 line-clamp-2 text-sm text-[#85849c]">{item.description}</p>
                            )}

                            <p className="mt-4 text-sm text-[#85849c]">
                                👥 {item.memberCount} {item.memberCount === 1 ? "member" : "members"}
                                <span className="mx-2">·</span>
                                {item.privateCommunity ? "🔒 Private" : "🌐 Public"}
                            </p>
                            <p className="mt-1 text-xs text-[#a3a2b6]">Created by {item.creatorName}</p>

                            <div className="relative z-10 mt-auto flex items-center gap-3 pt-6">
                                {joined ? (
                                    <>
                                        <Link to={`/communities/${item.id}`} {...prefetch}
                                              className="group/open inline-flex items-center gap-2.5 rounded-full bg-[#6957e8] py-2 pl-5 pr-2 text-sm font-semibold text-white shadow-md shadow-[#6957e8]/30 transition hover:bg-[#5846d4] hover:shadow-lg hover:shadow-[#6957e8]/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6957e8]">
                                            Open
                                            <span className="grid h-7 w-7 place-items-center rounded-full bg-white/20 transition group-hover/open:translate-x-0.5 group-hover/open:bg-white group-hover/open:text-[#6957e8]">
                                                <ArrowIcon />
                                            </span>
                                        </Link>
                                        {!isCreator && (
                                            <button onClick={() => toggle(item)}
                                                    className="ml-auto text-sm font-medium text-[#85849c] hover:text-red-600">
                                                Leave
                                            </button>
                                        )}
                                    </>
                                ) : (
                                    <>
                                        <button onClick={() => toggle(item)}
                                                className="rounded-full bg-[#6957e8] px-6 py-2.5 text-sm font-semibold text-white shadow-md shadow-[#6957e8]/30 transition hover:bg-[#5846d4] hover:shadow-lg hover:shadow-[#6957e8]/40">
                                            Join
                                        </button>
                                        <Link to={`/communities/${item.id}`} {...prefetch}
                                              className="rounded-full border border-[#e3e0f5] px-5 py-2.5 text-sm font-semibold text-[#3b3957] transition hover:border-[#6957e8] hover:text-[#6957e8]">
                                            View
                                        </Link>
                                    </>
                                )}
                            </div>
                        </article>
                    );
                })}
            </div>
        </WorkspaceLayout>
    );
}