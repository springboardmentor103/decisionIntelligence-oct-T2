import { useState } from "react";
import { Link } from "react-router-dom";
import { decisionApi } from "../api";
import { useMyCommunities } from "../hooks/useMyCommunities";
import { errorMessage } from "../api/client";

/* Owner control on the decision page: share the decision with one of my communities, or take it back. */
export default function ShareToCommunity({ decision, onChanged }) {
    const communities = useMyCommunities();
    const [target, setTarget] = useState("");
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState({ type: "", text: "" });

    const shared = decision.visibility === "COMMUNITY" && decision.communityId;
    const current = (communities || []).find((c) => c.id === decision.communityId);

    const apply = async (body, done) => {
        setBusy(true);
        setMessage({ type: "", text: "" });
        try {
            await decisionApi.update(decision.id, body);
            setMessage({ type: "success", text: done });
            await onChanged?.();
        } catch (e) {
            setMessage({ type: "error", text: errorMessage(e) });
        } finally {
            setBusy(false);
        }
    };

    const share = () => {
        const chosen = target || (communities || [])[0]?.id;
        if (!chosen) return;
        const name = (communities || []).find((c) => c.id === chosen)?.name || "the community";
        apply({ visibility: "COMMUNITY", communityId: chosen }, `Shared with ${name}. Its members can now see and vote.`);
    };
    // communityId "" clears the link, so the decision no longer appears in the community.
    const makePrivate = () => apply({ visibility: "PRIVATE", communityId: "" }, "Now private. Only you (and people you invited) can see it.");

    return (
        <section className="mt-6 rounded-3xl border bg-white p-7">
            <h2 className="text-xl font-semibold">Share with a community</h2>
            <p className="mt-1 text-sm text-[#85849c]">
                {shared
                    ? <>Shared with {current ? <Link to={`/communities/${current.id}`} className="font-semibold text-[#6957e8]">{current.name}</Link> : "a community"}. Its members can see this decision and vote.</>
                    : "Pick a community you belong to. Its members will see this decision and can vote."}
            </p>

            {communities === null && <p className="mt-4 text-sm text-[#85849c]">Loading your communities...</p>}
            {communities && communities.length === 0 && (
                <p className="mt-4 text-sm text-[#85849c]">
                    You have not joined any community yet. <Link to="/communities" className="font-semibold text-[#6957e8]">Find or create one →</Link>
                </p>
            )}

            {communities && communities.length > 0 && (
                <div className="mt-4 flex flex-wrap items-center gap-3">
                    <select aria-label="Community to share with" value={target || decision.communityId || communities[0].id}
                            onChange={(e) => setTarget(e.target.value)}
                            className="min-w-0 max-w-full rounded-xl border bg-white px-4 py-3 text-sm outline-none focus:border-[#6957e8]">
                        {communities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                    <button type="button" disabled={busy} onClick={share}
                            className="rounded-xl bg-[#6957e8] px-6 py-3 text-sm font-semibold text-white disabled:bg-[#cfcaf3]">
                        {shared ? "Move to this community" : "Share"}
                    </button>
                    {(shared || decision.visibility !== "PRIVATE") && (
                        <button type="button" disabled={busy} onClick={makePrivate}
                                className="rounded-xl border px-6 py-3 text-sm font-semibold hover:bg-[#f5f3fc] disabled:opacity-60">
                            Make private
                        </button>
                    )}
                </div>
            )}
            {message.text && (
                <p role="status" className={`mt-3 text-sm ${message.type === "error" ? "text-red-600" : "text-[#1f9d63]"}`}>{message.text}</p>
            )}
        </section>
    );
}
