import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { accountRoles, adminApi, moderationApi } from "../api";
import { errorMessage, session } from "../api/client";
import { formatDate, timeAgo } from "../api/format";
import WorkspaceLayout from "../components/WorkspaceLayout";

const STATUS_STYLE = {
    OPEN: "bg-[#fbf1dc] text-[#b27a10]",
    RESOLVED: "bg-[#e3f4ec] text-[#1f9d63]",
    DISMISSED: "bg-[#eeedf5] text-[#6b6a85]",
};

/* Moderation: review reported comments. Admins also get the audit log and user roles. */
export default function Moderation() {
    const isAdmin = accountRoles(session.user()).includes("ADMIN");
    const tabs = [["reports", "Reported comments"], ...(isAdmin ? [["audit", "Audit log"], ["users", "Users and roles"]] : [])];
    const [tab, setTab] = useState("reports");

    return (
        <WorkspaceLayout>
            <header>
                <h1 className="text-3xl font-semibold">Moderation</h1>
                <p className="mt-3 text-[#85849c]">Review reported comments and keep discussions healthy.</p>
            </header>

            <div className="mt-6 flex flex-wrap gap-2" role="tablist">
                {tabs.map(([key, label]) => (
                    <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => setTab(key)}
                            className={`rounded-xl px-5 py-2.5 text-sm font-semibold transition ${
                                tab === key ? "bg-[#6957e8] text-white" : "border bg-white text-[#6b6a85] hover:border-[#6957e8]"
                            }`}>
                        {label}
                    </button>
                ))}
            </div>

            <div className="mt-6">
                {tab === "reports" && <Reports />}
                {tab === "audit" && isAdmin && <AuditLog />}
                {tab === "users" && isAdmin && <Users />}
            </div>
        </WorkspaceLayout>
    );
}

function Reports() {
    const [status, setStatus] = useState("OPEN");
    const [reports, setReports] = useState(null);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [busyId, setBusyId] = useState("");

    const load = useCallback(async () => {
        try {
            setReports(await moderationApi.reports(status));
            setError("");
        } catch (e) {
            setReports([]);
            setError(errorMessage(e));
        }
    }, [status]);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- loading data from the backend
        load();
    }, [load]);

    const resolve = async (report, action) => {
        if (action === "REMOVE_COMMENT" && !window.confirm("Remove this comment for everyone?")) return;
        setBusyId(report.id);
        setError("");
        try {
            await moderationApi.resolve(report.id, action);
            setNotice(action === "REMOVE_COMMENT" ? "Comment removed." : "Report dismissed.");
            await load();
        } catch (e) {
            setError(errorMessage(e));
        } finally {
            setBusyId("");
        }
    };

    return (
        <>
            <div className="flex flex-wrap gap-2">
                {[["OPEN", "Open"], ["RESOLVED", "Resolved"], ["DISMISSED", "Dismissed"], ["", "All"]].map(([key, label]) => (
                    <button key={label} type="button" onClick={() => setStatus(key)}
                            className={`rounded-full border px-4 py-1.5 text-xs font-semibold ${
                                status === key ? "border-[#6957e8] bg-[#ebe8fc] text-[#6957e8]" : "bg-white text-[#85849c]"
                            }`}>
                        {label}
                    </button>
                ))}
            </div>

            {notice && <p className="mt-4 rounded-xl bg-purple-50 p-3 text-sm text-[#6957e8]">{notice}</p>}
            {error && <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-600">{error}</p>}

            {reports === null ? (
                <p className="mt-6 text-[#85849c]">Loading reports...</p>
            ) : reports.length === 0 ? (
                <div className="mt-6 rounded-3xl border bg-white p-10 text-center">
                    <p className="font-semibold">No reports here</p>
                    <p className="mt-2 text-sm text-[#85849c]">
                        You only see reports for decisions you own or moderate. Nothing needs your attention right now.
                    </p>
                </div>
            ) : (
                <ul className="mt-6 space-y-4">
                    {reports.map((r) => (
                        <li key={r.id} className="rounded-3xl border bg-white p-6">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <span className={`rounded-full px-3 py-1 text-xs font-bold ${STATUS_STYLE[r.status] || ""}`}>{r.status}</span>
                                <span className="text-xs text-[#aaa5bd]">Reported {timeAgo(r.createdAt)} by {r.reporterName}</span>
                            </div>
                            <p className="mt-4 rounded-2xl bg-[#f7f5ff] p-4 text-sm">
                                {r.commentRemoved ? <i className="text-[#aaa5bd]">This comment was removed.</i> : r.commentContent}
                            </p>
                            <p className="mt-3 text-xs text-[#85849c]">
                                By <b>{r.commentAuthorName}</b> on{" "}
                                {r.decisionId ? <Link to={`/decisions/${r.decisionId}`} className="font-semibold text-[#6957e8]">{r.decisionTitle}</Link> : "a decision"}
                            </p>
                            <p className="mt-2 text-sm"><b>Reason:</b> {r.reason}</p>
                            {r.status === "OPEN" && (
                                <div className="mt-4 flex flex-wrap gap-3">
                                    <button type="button" disabled={busyId === r.id} onClick={() => resolve(r, "REMOVE_COMMENT")}
                                            className="rounded-xl bg-red-500 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
                                        Remove comment
                                    </button>
                                    <button type="button" disabled={busyId === r.id} onClick={() => resolve(r, "DISMISS")}
                                            className="rounded-xl border px-5 py-2.5 text-sm font-semibold disabled:opacity-50">
                                        Dismiss report
                                    </button>
                                </div>
                            )}
                        </li>
                    ))}
                </ul>
            )}
        </>
    );
}

function AuditLog() {
    const [logs, setLogs] = useState(null);
    const [error, setError] = useState("");

    useEffect(() => {
        moderationApi.auditLogs().then(setLogs).catch((e) => {
            setLogs([]);
            setError(errorMessage(e));
        });
    }, []);

    if (logs === null) return <p className="text-[#85849c]">Loading audit log...</p>;
    return (
        <section className="rounded-3xl border bg-white p-6">
            {error && <p className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-600">{error}</p>}
            {logs.length === 0 ? (
                <p className="text-sm text-[#85849c]">No actions recorded yet.</p>
            ) : (
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[560px] text-left text-sm">
                        <thead>
                            <tr className="border-b text-[#85849c]">
                                <th className="py-2 pr-3">When</th><th className="py-2 pr-3">Who</th>
                                <th className="py-2 pr-3">Action</th><th className="py-2">Details</th>
                            </tr>
                        </thead>
                        <tbody>
                            {logs.map((l) => (
                                <tr key={l.id} className="border-b align-top last:border-0">
                                    <td className="whitespace-nowrap py-3 pr-3 text-[#85849c]">{formatDate(l.createdAt)} · {timeAgo(l.createdAt)}</td>
                                    <td className="py-3 pr-3">{l.actorName || "System"}</td>
                                    <td className="py-3 pr-3 font-semibold">{l.action.replaceAll("_", " ").toLowerCase()}</td>
                                    <td className="py-3 text-[#6b6a85]">{l.details}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </section>
    );
}

function Users() {
    const [users, setUsers] = useState(null);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const me = session.user();

    useEffect(() => {
        adminApi.users().then(setUsers).catch((e) => {
            setUsers([]);
            setError(errorMessage(e));
        });
    }, []);

    const currentRole = (u) => (u.roles.includes("ADMIN") ? "ADMIN" : u.roles.includes("MODERATOR") ? "MODERATOR" : "USER");

    const change = async (user, role) => {
        setError("");
        setNotice("");
        try {
            const updated = await adminApi.setRole(user.id, role);
            setUsers((old) => old.map((u) => (u.id === updated.id ? updated : u)));
            setNotice(`${updated.fullName} is now ${role}. They must log in again to use the new role.`);
        } catch (e) {
            setError(errorMessage(e));
        }
    };

    if (users === null) return <p className="text-[#85849c]">Loading users...</p>;
    return (
        <section className="rounded-3xl border bg-white p-6">
            {notice && <p className="mb-4 rounded-xl bg-purple-50 p-3 text-sm text-[#6957e8]">{notice}</p>}
            {error && <p className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-600">{error}</p>}
            <div className="overflow-x-auto">
                <table className="w-full min-w-[520px] text-left text-sm">
                    <thead>
                        <tr className="border-b text-[#85849c]">
                            <th className="py-2 pr-3">Name</th><th className="py-2 pr-3">Email</th>
                            <th className="py-2 pr-3">Joined</th><th className="py-2">Role</th>
                        </tr>
                    </thead>
                    <tbody>
                        {users.map((u) => (
                            <tr key={u.id} className="border-b last:border-0">
                                <td className="py-3 pr-3 font-medium">{u.fullName}</td>
                                <td className="py-3 pr-3 text-[#6b6a85]">{u.email}</td>
                                <td className="py-3 pr-3 text-[#85849c]">{formatDate(u.createdAt)}</td>
                                <td className="py-3">
                                    <select value={currentRole(u)} onChange={(e) => change(u, e.target.value)}
                                            disabled={u.id === me?.id} title={u.id === me?.id ? "You cannot change your own role" : ""}
                                            className="rounded-lg border bg-white px-3 py-2 disabled:bg-gray-50">
                                        <option value="USER">User</option>
                                        <option value="MODERATOR">Moderator</option>
                                        <option value="ADMIN">Admin</option>
                                    </select>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </section>
    );
}
