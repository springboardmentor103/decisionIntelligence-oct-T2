import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { accountRoles, analyticsApi, authApi, CATEGORIES, categoryLabel, decisionApi, statusLabel } from "../api";
import { errorMessage, session } from "../api/client";
import { formatDate } from "../api/format";
import { DayBars, Kpi, Panel } from "../components/StatBlocks";
import WorkspaceLayout from "../components/WorkspaceLayout";

const ROLE_STYLE = {
    ADMIN: "bg-[#fdebe6] text-[#d5522f]",
    MODERATOR: "bg-[#e5eefb] text-[#2f6fd1]",
    USER: "bg-[#ebe8fc] text-[#6957e8]",
};

const ROLE_TEXT = {
    ADMIN: "You can manage users, see platform analytics and the audit log.",
    MODERATOR: "You can review reported comments across the platform.",
    USER: "You can create decisions, vote in polls, join communities and take part in discussions.",
};

const splitList = (text) => (text || "").split(",").map((x) => x.trim()).filter(Boolean);

export default function Profile() {
    const navigate = useNavigate();
    const [user, setUser] = useState(null);
    const [form, setForm] = useState({ fullName: "", bio: "", interests: "", preferredCategories: [] });
    const [stats, setStats] = useState(null);
    const [decisions, setDecisions] = useState([]);
    const [saved, setSaved] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState({ type: "", text: "" });

    useEffect(() => {
        authApi.me()
            .then((u) => {
                setUser(u);
                setForm({
                    fullName: u.fullName || "",
                    bio: u.bio || "",
                    interests: u.interests || "",
                    preferredCategories: splitList(u.preferredCategories),
                });
            })
            .catch((e) => setMessage({ type: "error", text: errorMessage(e) }))
            .finally(() => setLoading(false));
        analyticsApi.me().then(setStats).catch(() => {});
        decisionApi.list({ scope: "mine" }).then(setDecisions).catch(() => {});
        decisionApi.saved().then(setSaved).catch(() => {});
    }, []);

    const set = (field) => (e) => setForm((old) => ({ ...old, [field]: e.target.value }));

    const toggleCategory = (value) =>
        setForm((old) => ({
            ...old,
            preferredCategories: old.preferredCategories.includes(value)
                ? old.preferredCategories.filter((c) => c !== value)
                : [...old.preferredCategories, value],
        }));

    const save = async (e) => {
        e.preventDefault();
        if (!form.fullName.trim()) {
            setMessage({ type: "error", text: "Name cannot be empty." });
            return;
        }
        setSaving(true);
        setMessage({ type: "", text: "" });
        try {
            const updated = await authApi.updateMe({
                fullName: form.fullName.trim(),
                bio: form.bio.trim(),
                interests: form.interests.trim(),
                preferredCategories: form.preferredCategories.join(","),
            });
            setUser(updated);
            // Keep the saved login in step with the new name.
            session.save({ accessToken: session.accessToken(), refreshToken: session.refreshToken(), user: { ...session.user(), fullName: updated.fullName } });
            setMessage({ type: "success", text: "Profile updated." });
        } catch (err) {
            setMessage({ type: "error", text: errorMessage(err) });
        } finally {
            setSaving(false);
        }
    };

    const logout = async () => {
        await authApi.logout();
        navigate("/login");
    };

    if (loading) return <WorkspaceLayout><p className="text-[#85849c]">Loading profile...</p></WorkspaceLayout>;
    if (!user) {
        return <WorkspaceLayout><p className="rounded-xl bg-red-50 p-4 text-sm text-red-600">{message.text || "Could not load your profile."}</p></WorkspaceLayout>;
    }

    const roles = accountRoles(user);
    const topRole = roles.includes("ADMIN") ? "ADMIN" : roles.includes("MODERATOR") ? "MODERATOR" : "USER";
    const initials = user.fullName.split(" ").filter(Boolean).map((x) => x[0]).join("").slice(0, 2).toUpperCase();

    return (
        <WorkspaceLayout>
            {/* ---------- header ---------- */}
            <div className="rounded-3xl border bg-white p-7">
                <div className="flex flex-wrap items-center gap-6">
                    <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-[#e8e2ff] text-2xl font-bold text-[#6957e8]">
                        {initials}
                    </div>
                    <div className="min-w-0 flex-1">
                        <h1 className="truncate text-2xl font-semibold">{user.fullName}</h1>
                        <p className="mt-1 text-sm text-[#85849c]">{user.email}</p>
                        <div className="mt-3 flex flex-wrap items-center gap-2">
                            {roles.map((r) => (
                                <span key={r} className={`rounded-full px-3 py-1 text-xs font-bold ${ROLE_STYLE[r] || ROLE_STYLE.USER}`}>{r}</span>
                            ))}
                            {user.createdAt && <span className="text-xs text-[#aaa5bd]">Member since {formatDate(user.createdAt)}</span>}
                        </div>
                    </div>
                    <button type="button" onClick={logout}
                            className="rounded-xl border border-red-200 px-6 py-3 font-semibold text-red-500 hover:bg-red-50">
                        Log out
                    </button>
                </div>
                {user.bio && <p className="mt-5 max-w-3xl text-sm text-[#6b6a85]">{user.bio}</p>}
                <p className="mt-4 text-xs text-[#aaa5bd]">{ROLE_TEXT[topRole]}</p>
            </div>

            {/* ---------- stats ---------- */}
            <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <Kpi label="Decisions" value={stats?.decisionsTotal ?? "-"} />
                <Kpi label="Polls voted in" value={stats?.pollsVoted ?? "-"} />
                <Kpi label="Comments" value={stats?.commentsPosted ?? "-"} />
                <Kpi label="Saved" value={stats?.savedDecisions ?? "-"} />
            </div>

            <div className="mt-6 grid gap-6 xl:grid-cols-[1.2fr_1fr]">
                {/* ---------- edit form ---------- */}
                <section className="rounded-3xl border bg-white p-7">
                    <h2 className="text-xl font-semibold">Edit profile</h2>
                    <form onSubmit={save} className="mt-6 space-y-5">
                        <div>
                            <label htmlFor="p-name" className="mb-2 block text-sm font-semibold">Display name</label>
                            <input id="p-name" value={form.fullName} onChange={set("fullName")} maxLength={150}
                                   className="w-full rounded-xl border p-3.5 outline-none focus:border-[#6957e8]" />
                        </div>
                        <div>
                            <label htmlFor="p-email" className="mb-2 block text-sm font-semibold">Email</label>
                            <input id="p-email" type="email" value={user.email} readOnly
                                   className="w-full rounded-xl border bg-gray-50 p-3.5 text-[#85849c]" />
                        </div>
                        <div>
                            <label htmlFor="p-bio" className="mb-2 block text-sm font-semibold">About me</label>
                            <textarea id="p-bio" rows="4" value={form.bio} onChange={set("bio")} maxLength={500}
                                      placeholder="A few words about yourself"
                                      className="w-full resize-none rounded-xl border p-3.5 outline-none focus:border-[#6957e8]" />
                            <p className="mt-1 text-right text-xs text-[#aaa5bd]">{form.bio.length}/500</p>
                        </div>
                        <div>
                            <label htmlFor="p-int" className="mb-2 block text-sm font-semibold">Interests</label>
                            <input id="p-int" value={form.interests} onChange={set("interests")} maxLength={500}
                                   placeholder="e.g. travel, coding, finance"
                                   className="w-full rounded-xl border p-3.5 outline-none focus:border-[#6957e8]" />
                        </div>
                        <div>
                            <p className="mb-2 text-sm font-semibold">Preferred categories</p>
                            <div className="flex flex-wrap gap-2">
                                {CATEGORIES.map((c) => {
                                    const on = form.preferredCategories.includes(c.value);
                                    return (
                                        <button key={c.value} type="button" onClick={() => toggleCategory(c.value)} aria-pressed={on}
                                                className={`rounded-full border px-4 py-1.5 text-sm font-semibold transition ${
                                                    on ? "border-[#6957e8] bg-[#ebe8fc] text-[#6957e8]" : "bg-white text-[#85849c] hover:border-[#6957e8]"
                                                }`}>
                                            {c.label}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-4">
                            <button disabled={saving}
                                    className="rounded-xl bg-[#6957e8] px-6 py-3 font-semibold text-white disabled:bg-[#cfcaf3]">
                                {saving ? "Saving..." : "Save changes"}
                            </button>
                            {message.text && (
                                <p role="status" className={`text-sm ${message.type === "error" ? "text-red-600" : "text-[#1f9d63]"}`}>{message.text}</p>
                            )}
                        </div>
                    </form>
                </section>

                <div className="space-y-6">
                    <Panel title="Activity (last 14 days)">
                        <DayBars days={stats?.activityLast14Days} label="actions" />
                        <Link to="/analytics" className="mt-4 inline-block text-sm font-semibold text-[#6957e8]">See all analytics →</Link>
                    </Panel>

                    <Panel title="My recent decisions">
                        {decisions.length === 0 && <p className="text-sm text-[#85849c]">No decisions yet.</p>}
                        <ul className="divide-y">
                            {decisions.slice(0, 5).map((item) => (
                                <li key={item.id}>
                                    <Link to={`/decisions/${item.id}`} className="flex items-center justify-between gap-3 py-3 hover:text-[#6957e8]">
                                        <span className="truncate font-medium">{item.title}</span>
                                        <span className="shrink-0 text-xs text-[#85849c]">{categoryLabel(item.category)} · {statusLabel(item.status)}</span>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </Panel>

                    <Panel title="Saved decisions">
                        {saved.length === 0 && <p className="text-sm text-[#85849c]">Nothing saved yet. Use the Save button on a decision.</p>}
                        <ul className="divide-y">
                            {saved.slice(0, 5).map((item) => (
                                <li key={item.id}>
                                    <Link to={`/decisions/${item.id}`} className="flex items-center justify-between gap-3 py-3 hover:text-[#6957e8]">
                                        <span className="truncate font-medium">{item.title}</span>
                                        <span className="shrink-0 text-xs text-[#85849c]">{statusLabel(item.status)}</span>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </Panel>
                </div>
            </div>
        </WorkspaceLayout>
    );
}
