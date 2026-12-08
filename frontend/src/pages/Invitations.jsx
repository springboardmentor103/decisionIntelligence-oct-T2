import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import WorkspaceLayout from "../components/WorkspaceLayout";
import { invitationApi } from "../api";
import { errorMessage } from "../api/client";
import { timeAgo } from "../api/format";
import { getCached, setCached } from "../api/pageCache";

/* "My invitations": people who invited me to vote on a decision or to join a community. */
export default function Invitations() {
    const navigate = useNavigate();
    const [items, setItems] = useState(() => getCached("invitations") ?? null); // shows the last result at once, then refreshes
    const [error, setError] = useState("");
    const [busyId, setBusyId] = useState("");

    const load = useCallback(async () => {
        try {
            const list = await invitationApi.mine();
            setCached("invitations", list);
            setItems(list);
            setError("");
        } catch (e) {
            setError(errorMessage(e));
            setItems((old) => old || []);
        }
    }, []);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- loading data from the backend on page open
        load();
    }, [load]);

    const answer = async (item, accept) => {
        setBusyId(item.id);
        setError("");
        const kind = item.kind === "COMMUNITY" ? "communities" : "decisions";
        try {
            if (accept) await invitationApi.accept(kind, item.id);
            else await invitationApi.decline(kind, item.id);
            setCached("invitations", (getCached("invitations") || []).filter((i) => i.id !== item.id)); // answered: drop it from the saved list
            window.dispatchEvent(new Event("dh:notifications-changed"));
            if (accept) navigate(item.kind === "COMMUNITY" ? `/communities/${item.targetId}` : `/decisions/${item.targetId}`);
            else await load();
        } catch (e) {
            setError(errorMessage(e));
        } finally {
            setBusyId("");
        }
    };

    return (
        <WorkspaceLayout>
            <h1 className="text-3xl font-semibold">Invitations</h1>
            <p className="mt-2 text-[#85849c]">People who invited you to vote on a decision or to join a community.</p>

            {error && <p className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-600">{error}</p>}

            {items === null && <p className="mt-8 text-[#85849c]">Loading invitations...</p>}
            {items && items.length === 0 && (
                <p className="mt-8 rounded-3xl border bg-white p-8 text-[#85849c]">You have no pending invitations.</p>
            )}

            <ul className="mt-6 space-y-4">
                {(items || []).map((item) => (
                    <li key={`${item.kind}-${item.id}`} className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border bg-white p-6">
                        <div className="min-w-0">
                            <span className="rounded-lg bg-[#eeeaff] px-2.5 py-1 text-xs font-bold uppercase text-[#6957e8]">
                                {item.kind === "COMMUNITY" ? "Community" : "Vote on decision"}
                            </span>
                            <p className="mt-3 break-words text-lg font-semibold">{item.targetTitle}</p>
                            <p className="mt-1 text-sm text-[#85849c]">
                                Invited by {item.invitedByName || "someone"} · {timeAgo(item.createdAt)}
                            </p>
                            <Link to={item.kind === "COMMUNITY" ? `/communities/${item.targetId}` : `/decisions/${item.targetId}`}
                                  className="mt-2 inline-block text-sm font-semibold text-[#6957e8]">Take a look first →</Link>
                        </div>
                        <div className="flex gap-3">
                            <button disabled={busyId === item.id} onClick={() => answer(item, true)}
                                    className="rounded-xl bg-[#6957e8] px-6 py-3 text-sm font-semibold text-white disabled:bg-[#cfcaf3]">Accept</button>
                            <button disabled={busyId === item.id} onClick={() => answer(item, false)}
                                    className="rounded-xl border px-6 py-3 text-sm font-semibold hover:bg-[#f5f3fc]">Decline</button>
                        </div>
                    </li>
                ))}
            </ul>
        </WorkspaceLayout>
    );
}
