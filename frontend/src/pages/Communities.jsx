import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import WorkspaceLayout from "../components/WorkspaceLayout";
import { CATEGORIES, categoryLabel, communityApi } from "../api";
import { errorMessage } from "../api/client";

export default function Communities() {
    const [communities, setCommunities] = useState([]);
    const [category, setCategory] = useState("ALL");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    const [showForm, setShowForm] = useState(false);
    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [newCategory, setNewCategory] = useState("TECHNOLOGY");
    const [isPrivate, setIsPrivate] = useState(false);

    const load = () =>
        communityApi
            .list()
            .then(setCommunities)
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

    return (
        <WorkspaceLayout>
            <header className="flex flex-wrap justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-semibold">Communities</h1>
                    <p className="mt-3 text-[#85849c]">Join groups by category and get advice from people who have been there.</p>
                </div>
                <button onClick={() => setShowForm(!showForm)} className="rounded-xl bg-[#6957e8] px-6 py-4 font-semibold text-white">
                    Create community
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
                            className={`rounded-full border px-5 py-3 ${category === item.value ? "bg-[#6957e8] text-white" : "bg-white"}`}>
                        {item.label}
                    </button>
                ))}
            </div>

            {loading && <p className="mt-8 text-[#85849c]">Loading communities...</p>}
            {!loading && visible.length === 0 && <p className="mt-8 text-[#85849c]">No communities here yet. Create the first one.</p>}

            <div className="mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                {visible.map((item) => {
                    const joined = Boolean(item.myRole);
                    return (
                        <div key={item.id} className="rounded-3xl border bg-white p-7">
                            <span className="rounded-lg bg-[#eeeaff] px-3 py-2 text-xs font-bold uppercase text-[#6957e8]">
                                {categoryLabel(item.category)}
                            </span>
                            <h2 className="mt-7 text-xl font-semibold">
                                <Link to={`/communities/${item.id}`} className="hover:text-[#6957e8]">{item.name}</Link>
                            </h2>
                            {item.description && <p className="mt-2 text-sm text-[#85849c]">{item.description}</p>}
                            <p className="mt-3 text-sm text-[#85849c]">
                                {item.memberCount} members · {item.privateCommunity ? "Private" : "Public"} · by {item.creatorName}
                            </p>
                            <button onClick={() => toggle(item)}
                                    className={`mt-6 rounded-xl px-5 py-3 font-semibold ${joined ? "border bg-white" : "bg-[#6957e8] text-white"}`}>
                                {joined ? (item.myRole === "ADMIN" ? "Admin · Leave" : "Joined · Leave") : "Join community"}
                            </button>
                            <Link to={`/communities/${item.id}`} className="ml-3 text-sm font-semibold text-[#6957e8]">Open →</Link>
                        </div>
                    );
                })}
            </div>
        </WorkspaceLayout>
    );
}
