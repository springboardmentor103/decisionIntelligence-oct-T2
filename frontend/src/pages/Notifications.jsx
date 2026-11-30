import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { notificationApi } from "../api";
import { timeAgo, toDate } from "../api/format";
import WorkspaceLayout from "../components/WorkspaceLayout";

/* ------------------------------------------------------------------ */
/* How each backend notification type is shown                         */
/* ------------------------------------------------------------------ */
const GROUPS = {
    discussion: { label: "Discussion", tone: "bg-[#ebe8fc] text-[#6957e8]" },
    polls: { label: "Polls", tone: "bg-[#e3f4ec] text-[#1f9d63]" },
    decisions: { label: "Decisions", tone: "bg-[#e5eefb] text-[#2f6fd1]" },
    moderation: { label: "Moderation", tone: "bg-[#fdebe6] text-[#d5522f]" },
    account: { label: "Account", tone: "bg-[#fbf1dc] text-[#b27a10]" },
};

const TYPE_GROUP = {
    COMMENT_ON_DECISION: "discussion",
    COMMENT_REPLY: "discussion",
    COMMENT_LIKED: "discussion",
    POLL_CREATED: "polls",
    POLL_CLOSED: "polls",
    VOTING_REMINDER: "polls",
    DECISION_STATUS: "decisions",
    COMMENT_REMOVED: "moderation",
    COMMENT_REPORTED: "moderation",
    REPORT_RESOLVED: "moderation",
    ROLE_CHANGED: "account",
    MEMBER_REMOVED: "account",
};

const groupOf = (type) => TYPE_GROUP[type] || "account";

/* Small inline icons so no extra package is needed. */
function Icon({ group }) {
    const paths = {
        discussion: "M4 5h16v10H9l-5 4V5z",
        polls: "M5 20V10m7 10V4m7 16v-7",
        decisions: "M5 12l4 4 10-10",
        moderation: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z",
        account: "M12 12a4 4 0 100-8 4 4 0 000 8zm-8 8a8 8 0 0116 0",
    };
    return (
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2"
             strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d={paths[group] || paths.account} />
        </svg>
    );
}

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */
function dayBucket(value) {
    const date = toDate(value);
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const dayMs = 24 * 60 * 60 * 1000;
    const diff = Math.floor((startOfToday.getTime() - new Date(date).setHours(0, 0, 0, 0)) / dayMs);
    if (diff <= 0) return "Today";
    if (diff === 1) return "Yesterday";
    if (diff < 7) return "This week";
    return "Earlier";
}

// Only open links that exist in this app (the backend may send others, e.g. the moderation page).
const SAFE_PREFIXES = ["/decisions", "/communities", "/polls", "/profile"];
const safeLink = (link) => (link && SAFE_PREFIXES.some((p) => link.startsWith(p)) ? link : null);

const announceChange = () => window.dispatchEvent(new Event("dh:notifications-changed"));

const BUCKET_ORDER = ["Today", "Yesterday", "This week", "Earlier"];

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */
export default function Notifications() {
    const navigate = useNavigate();
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [tab, setTab] = useState("all"); // all | unread
    const [group, setGroup] = useState("all"); // all | discussion | polls | ...
    const [busy, setBusy] = useState(false);

    const load = useCallback(async () => {
        try {
            const data = await notificationApi.list(false);
            setItems(data);
            setError("");
        } catch (err) {
            setError(err?.response?.data?.message || "Could not load your notifications.");
        } finally {
            setLoading(false);
        }
    }, []);

    // Load once, then check for new notifications every 30 seconds.
    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        load();
        const timer = setInterval(load, 30000);
        return () => clearInterval(timer);
    }, [load]);

    const unread = items.filter((n) => !n.read).length;

    const counts = useMemo(() => {
        const result = { all: items.length };
        Object.keys(GROUPS).forEach((key) => {
            result[key] = items.filter((n) => groupOf(n.type) === key).length;
        });
        return result;
    }, [items]);

    const visible = useMemo(
        () => items
            .filter((n) => (tab === "unread" ? !n.read : true))
            .filter((n) => (group === "all" ? true : groupOf(n.type) === group)),
        [items, tab, group]
    );

    const sections = useMemo(() => {
        const map = {};
        visible.forEach((n) => {
            const key = dayBucket(n.createdAt);
            (map[key] = map[key] || []).push(n);
        });
        return BUCKET_ORDER.filter((key) => map[key]).map((key) => [key, map[key]]);
    }, [visible]);

    /* ---------- actions (update the screen first, undo if the server says no) ---------- */
    const markRead = async (item) => {
        if (item.read) return;
        setItems((old) => old.map((n) => (n.id === item.id ? { ...n, read: true } : n)));
        try {
            await notificationApi.markRead(item.id);
            announceChange();
        } catch {
            setItems((old) => old.map((n) => (n.id === item.id ? { ...n, read: false } : n)));
        }
    };

    const markAll = async () => {
        if (unread === 0 || busy) return;
        const before = items;
        setBusy(true);
        setItems((old) => old.map((n) => ({ ...n, read: true })));
        try {
            await notificationApi.markAllRead();
            announceChange();
        } catch {
            setItems(before);
        } finally {
            setBusy(false);
        }
    };

    const remove = async (item) => {
        const before = items;
        setItems((old) => old.filter((n) => n.id !== item.id));
        try {
            await notificationApi.remove(item.id);
            announceChange();
        } catch {
            setItems(before);
        }
    };

    const open = async (item) => {
        await markRead(item);
        const target = safeLink(item.link);
        if (target) navigate(target);
    };

    /* ---------- screen ---------- */
    return (
        <WorkspaceLayout>
            <header className="flex flex-wrap items-start justify-between gap-4">
                <div>
                    <div className="flex items-center gap-3">
                        <h1 className="text-3xl font-semibold">Notifications</h1>
                        {unread > 0 && (
                            <span className="rounded-full bg-[#6957e8] px-3 py-1 text-xs font-semibold text-white">
                                {unread} new
                            </span>
                        )}
                    </div>
                    <p className="mt-3 text-[#85849c]">
                        Reminders, replies and updates across your boards and communities.
                    </p>
                </div>
                <div className="flex gap-3 print:hidden">
                    <button type="button" onClick={load}
                            className="rounded-xl border bg-white px-4 py-3 text-sm font-semibold hover:bg-[#f5f3fc]">
                        Refresh
                    </button>
                    <button type="button" onClick={markAll} disabled={unread === 0 || busy}
                            className="rounded-xl bg-[#6957e8] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#5846d6] disabled:cursor-not-allowed disabled:bg-[#cfcaf3]">
                        Mark all as read
                    </button>
                </div>
            </header>

            <div className="mt-8 grid gap-6 xl:grid-cols-[1.7fr_0.7fr]">
                {/* ---------------- list ---------------- */}
                <section className="rounded-3xl border bg-white">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b px-6 py-4">
                        <div className="flex rounded-xl bg-[#f5f3fc] p-1 text-sm font-semibold" role="tablist">
                            {[["all", "All"], ["unread", `Unread (${unread})`]].map(([key, label]) => (
                                <button key={key} type="button" role="tab" aria-selected={tab === key}
                                        onClick={() => setTab(key)}
                                        className={`rounded-lg px-4 py-2 transition ${tab === key ? "bg-white text-[#111126] shadow-sm" : "text-[#85849c]"}`}>
                                    {label}
                                </button>
                            ))}
                        </div>
                        <div className="flex flex-wrap gap-2">
                            {[["all", "All types"], ...Object.entries(GROUPS).map(([k, g]) => [k, g.label])].map(([key, label]) => (
                                <button key={key} type="button" onClick={() => setGroup(key)}
                                        className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                                            group === key ? "border-[#6957e8] bg-[#ebe8fc] text-[#6957e8]" : "text-[#85849c] hover:bg-[#f5f3fc]"
                                        }`}>
                                    {label}
                                </button>
                            ))}
                        </div>
                    </div>

                    {loading ? (
                        <div className="space-y-5 p-6" aria-busy="true">
                            {[0, 1, 2, 3].map((n) => (
                                <div key={n} className="flex animate-pulse gap-4">
                                    <div className="h-11 w-11 rounded-full bg-[#ebe8fc]" />
                                    <div className="flex-1 space-y-3">
                                        <div className="h-4 w-1/3 rounded bg-[#ebe8fc]" />
                                        <div className="h-3 w-2/3 rounded bg-[#f1eefb]" />
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : error ? (
                        <div className="p-10 text-center">
                            <p className="font-semibold">Something went wrong</p>
                            <p className="mt-2 text-sm text-[#85849c]">{error}</p>
                            <button type="button" onClick={load}
                                    className="mt-5 rounded-xl bg-[#6957e8] px-5 py-2.5 text-sm font-semibold text-white">
                                Try again
                            </button>
                        </div>
                    ) : sections.length === 0 ? (
                        <div className="p-12 text-center">
                            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#ebe8fc] text-[#6957e8]">
                                <Icon group="decisions" />
                            </div>
                            <p className="mt-4 font-semibold">
                                {tab === "unread" ? "You are all caught up" : "No notifications yet"}
                            </p>
                            <p className="mt-2 text-sm text-[#85849c]">
                                {tab === "unread"
                                    ? "There is nothing new to read."
                                    : "Comments, replies, poll updates and reminders will show up here."}
                            </p>
                        </div>
                    ) : (
                        <div>
                            {sections.map(([bucket, list]) => (
                                <div key={bucket}>
                                    <p className="bg-[#faf9fe] px-6 py-2 text-xs font-semibold uppercase tracking-wide text-[#85849c]">
                                        {bucket}
                                    </p>
                                    <ul>
                                        {list.map((item) => {
                                            const g = GROUPS[groupOf(item.type)] || GROUPS.account;
                                            const target = safeLink(item.link);
                                            return (
                                                <li key={item.id}
                                                    className={`group flex gap-4 border-b px-6 py-5 last:border-0 ${item.read ? "" : "bg-[#faf9ff]"}`}>
                                                    <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${g.tone}`}>
                                                        <Icon group={groupOf(item.type)} />
                                                    </span>

                                                    <button type="button" onClick={() => open(item)}
                                                            className="min-w-0 flex-1 text-left">
                                                        <span className="flex items-center gap-2">
                                                            <span className={`truncate ${item.read ? "font-medium" : "font-semibold"}`}>
                                                                {item.title}
                                                            </span>
                                                            {!item.read && (
                                                                <span className="h-2 w-2 shrink-0 rounded-full bg-[#6957e8]"
                                                                      aria-label="Unread" />
                                                            )}
                                                        </span>
                                                        {item.message && (
                                                            <span className="mt-1 block text-sm text-[#6b6a85]">{item.message}</span>
                                                        )}
                                                        <span className="mt-2 flex items-center gap-3 text-xs">
                                                            <span className="text-[#aaa5bd]">{timeAgo(item.createdAt)}</span>
                                                            <span className={`rounded-full px-2 py-0.5 font-semibold ${g.tone}`}>{g.label}</span>
                                                            {target && <span className="font-semibold text-[#6957e8]">View →</span>}
                                                        </span>
                                                    </button>

                                                    <div className="flex shrink-0 items-start gap-1 print:hidden">
                                                        {!item.read && (
                                                            <button type="button" onClick={() => markRead(item)}
                                                                    title="Mark as read"
                                                                    className="rounded-lg px-2 py-1 text-xs font-semibold text-[#6957e8] hover:bg-[#ebe8fc]">
                                                                Mark read
                                                            </button>
                                                        )}
                                                        <button type="button" onClick={() => remove(item)}
                                                                title="Delete" aria-label={`Delete notification: ${item.title}`}
                                                                className="rounded-lg px-2 py-1 text-xs font-semibold text-[#a3a1b8] hover:bg-[#fdebe6] hover:text-[#d5522f]">
                                                            Delete
                                                        </button>
                                                    </div>
                                                </li>
                                            );
                                        })}
                                    </ul>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                {/* ---------------- side panel ---------------- */}
                <aside className="space-y-6">
                    <section className="rounded-3xl border bg-white p-6">
                        <h2 className="text-lg font-semibold">Summary</h2>
                        <div className="mt-4 grid grid-cols-2 gap-3">
                            <div className="rounded-2xl bg-[#f5f3fc] p-4">
                                <p className="text-2xl font-semibold text-[#6957e8]">{unread}</p>
                                <p className="mt-1 text-xs text-[#85849c]">Unread</p>
                            </div>
                            <div className="rounded-2xl bg-[#f5f3fc] p-4">
                                <p className="text-2xl font-semibold">{items.length}</p>
                                <p className="mt-1 text-xs text-[#85849c]">Total</p>
                            </div>
                        </div>
                        <ul className="mt-5 space-y-3 text-sm">
                            {Object.entries(GROUPS).map(([key, g]) => (
                                <li key={key} className="flex items-center justify-between">
                                    <span className="flex items-center gap-2">
                                        <span className={`flex h-7 w-7 items-center justify-center rounded-full ${g.tone}`}>
                                            <Icon group={key} />
                                        </span>
                                        {g.label}
                                    </span>
                                    <span className="font-semibold">{counts[key] || 0}</span>
                                </li>
                            ))}
                        </ul>
                    </section>

                    <section className="rounded-3xl border bg-white p-6">
                        <h2 className="text-lg font-semibold">What you are notified about</h2>
                        <ul className="mt-4 space-y-3 text-sm text-[#6b6a85]">
                            <li>Comments, replies and likes on your decisions</li>
                            <li>New polls and polls that have closed</li>
                            <li>Voting reminders (24 hours before a poll closes)</li>
                            <li>Decision status changes</li>
                            <li>Moderation updates and role changes</li>
                        </ul>
                        <p className="mt-4 text-xs text-[#aaa5bd]">
                            Notifications refresh automatically every 30 seconds.
                        </p>
                    </section>
                </aside>
            </div>
        </WorkspaceLayout>
    );
}
