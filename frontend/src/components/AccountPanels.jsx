import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { accountApi } from "../api";
import { errorMessage, session } from "../api/client";
import { formatDate } from "../api/format";
import { Panel } from "./StatBlocks";

/* Polls the user has voted in (the chosen option stays private). */
export function VotingHistoryPanel() {
    const [rows, setRows] = useState(null);
    const [error, setError] = useState("");

    useEffect(() => {
        accountApi.votingHistory().then(setRows).catch((e) => {
            setError(errorMessage(e));
            setRows([]);
        });
    }, []);

    return (
        <Panel title="My voting history">
            {error && <p className="text-sm text-red-600">{error}</p>}
            {rows === null && <p className="text-sm text-[#85849c]">Loading...</p>}
            {rows && rows.length === 0 && !error && <p className="text-sm text-[#85849c]">You have not voted in any poll yet.</p>}
            <ul className="divide-y">
                {(rows || []).slice(0, 15).map((r) => (
                    <li key={r.pollId} className="py-3">
                        <Link to={`/decisions/${r.decisionId}`} className="font-medium hover:text-[#6957e8]">{r.pollQuestion}</Link>
                        <p className="mt-0.5 text-xs text-[#85849c]">
                            {r.decisionTitle} · {r.pollStatus === "OPEN" ? "Open" : "Closed"} · voted {formatDate(r.votedAt)}
                        </p>
                    </li>
                ))}
            </ul>
            {rows && rows.length > 15 && <p className="mt-2 text-xs text-[#aaa5bd]">Showing the latest 15 of {rows.length}.</p>}
        </Panel>
    );
}

/* Deactivate the account: type DELETE (and the password for password accounts). */
export function DeactivatePanel() {
    const navigate = useNavigate();
    const [open, setOpen] = useState(false);
    const [confirmation, setConfirmation] = useState("");
    const [password, setPassword] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    const submit = async (e) => {
        e.preventDefault();
        setBusy(true);
        setError("");
        try {
            await accountApi.deactivate(confirmation.trim(), password);
            session.clear();
            navigate("/login");
        } catch (err) {
            setError(errorMessage(err));
        } finally {
            setBusy(false);
        }
    };

    return (
        <Panel title="Deactivate account">
            {!open ? (
                <>
                    <p className="text-sm text-[#85849c]">Your account is disabled and you are logged out everywhere. Your data is kept.</p>
                    <button type="button" onClick={() => setOpen(true)}
                            className="mt-4 rounded-xl border border-red-200 px-5 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50">
                        Deactivate my account
                    </button>
                </>
            ) : (
                <form onSubmit={submit} className="space-y-3">
                    <input value={confirmation} onChange={(e) => setConfirmation(e.target.value)} placeholder='Type DELETE to confirm'
                           aria-label="Type DELETE to confirm" className="w-full rounded-xl border px-4 py-3 text-sm outline-none focus:border-red-400" />
                    <input type="password" value={password} onChange={(e) => setPassword(e.target.value)}
                           placeholder="Your password (leave empty if you only use Google)" aria-label="Password"
                           className="w-full rounded-xl border px-4 py-3 text-sm outline-none focus:border-red-400" />
                    {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
                    <div className="flex gap-3">
                        <button disabled={busy || confirmation.trim() !== "DELETE"}
                                className="rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white disabled:bg-red-200">
                            {busy ? "Working..." : "Deactivate"}
                        </button>
                        <button type="button" onClick={() => setOpen(false)} className="rounded-xl border px-5 py-2.5 text-sm font-semibold">Cancel</button>
                    </div>
                </form>
            )}
        </Panel>
    );
}
