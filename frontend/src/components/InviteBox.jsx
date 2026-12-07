import { useCallback, useEffect, useState } from "react";
import { communityApi, invitationApi } from "../api";
import { errorMessage } from "../api/client";

const STATUS_STYLE = {
    PENDING: "bg-[#fff4d6] text-[#a8740a]",
    ACCEPTED: "bg-[#e3f7ec] text-[#1f9d63]",
    DECLINED: "bg-[#fdebe6] text-[#d5522f]",
};

/* Invite people by email. kind = "decision" (invite friends to vote) or "community" (invite people to join). */
export default function InviteBox({ kind, targetId }) {
    const [email, setEmail] = useState("");
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState({ type: "", text: "" });
    const [list, setList] = useState([]);
    const isDecision = kind === "decision";

    const load = useCallback(async () => {
        if (!isDecision) return;
        try {
            setList(await invitationApi.forDecision(targetId));
        } catch {
            /* the list is only a convenience */
        }
    }, [isDecision, targetId]);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- loading data from the backend on open
        load();
    }, [load]);

    const send = async (e) => {
        e.preventDefault();
        if (!email.trim() || busy) return;
        setBusy(true);
        setMessage({ type: "", text: "" });
        try {
            if (isDecision) await invitationApi.inviteToDecision(targetId, email.trim());
            else await communityApi.invite(targetId, email.trim());
            setMessage({ type: "success", text: `Invitation sent to ${email.trim()}.` });
            setEmail("");
            await load();
        } catch (err) {
            setMessage({ type: "error", text: errorMessage(err) });
        } finally {
            setBusy(false);
        }
    };

    const cancel = async (invitation) => {
        try {
            await invitationApi.cancel(targetId, invitation.id);
            await load();
        } catch (err) {
            setMessage({ type: "error", text: errorMessage(err) });
        }
    };

    return (
        <section className="mt-6 rounded-3xl border bg-white p-7">
            <h2 className="text-xl font-semibold">{isDecision ? "Invite friends to vote" : "Invite people to this community"}</h2>
            <p className="mt-1 text-sm text-[#85849c]">
                {isDecision
                    ? "They get a notification and an email, and can open this decision and vote."
                    : "They get a notification and an email, and can accept to join (also for private communities)."}
            </p>
            <form onSubmit={send} className="mt-4 flex flex-wrap gap-3">
                <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
                       placeholder="friend@example.com" aria-label="Email to invite"
                       className="min-w-0 flex-1 rounded-xl border px-4 py-3 text-sm outline-none focus:border-[#6957e8]" />
                <button disabled={busy}
                        className="rounded-xl bg-[#6957e8] px-6 py-3 text-sm font-semibold text-white disabled:bg-[#cfcaf3]">
                    {busy ? "Sending..." : "Send invitation"}
                </button>
            </form>
            {message.text && (
                <p role="status" className={`mt-3 text-sm ${message.type === "error" ? "text-red-600" : "text-[#1f9d63]"}`}>{message.text}</p>
            )}
            {isDecision && list.length > 0 && (
                <ul className="mt-5 divide-y text-sm">
                    {list.map((i) => (
                        <li key={i.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                            <span className="break-all">{i.inviteeEmail}</span>
                            <span className="flex items-center gap-3">
                                <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_STYLE[i.status] || ""}`}>{i.status}</span>
                                <button type="button" onClick={() => cancel(i)} className="text-xs font-semibold text-red-500 hover:underline">Remove</button>
                            </span>
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}
