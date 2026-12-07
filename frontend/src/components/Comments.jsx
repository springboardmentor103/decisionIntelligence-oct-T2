import { useCallback, useEffect, useState } from "react";
import { commentApi } from "../api";
import { errorMessage } from "../api/client";
import { timeAgo } from "../api/format";
import { accountRoles } from "../api";
import { session } from "../api/client";

const TYPES = [
    { value: "COMMENT", label: "Comment" },
    { value: "SUGGESTION", label: "Suggestion" },
    { value: "QUESTION", label: "Question" },
    { value: "EXPERT_RECOMMENDATION", label: "Expert recommendation" },
];
const TYPE_BADGE = {
    SUGGESTION: "bg-[#e3f7ec] text-[#1f9d63]",
    QUESTION: "bg-[#e5eefb] text-[#2f6fd1]",
    EXPERT_RECOMMENDATION: "bg-[#fff4d6] text-[#a8740a]",
};
const typeLabel = (v) => TYPES.find((t) => t.value === v)?.label || v;

/* One comment (or reply) with its action buttons. */
function CommentItem({ comment, options, actions, isReply }) {
    const { reply, startEdit, remove, like, report } = actions;
    const optionName = options.find((o) => o.id === comment.optionId)?.name;
    const mine = comment.canEdit;

    return (
        <div className={`flex gap-3 ${isReply ? "mt-4" : ""}`}>
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#e8e2ff] text-sm font-bold text-[#6957e8]">
                {comment.authorName?.[0]?.toUpperCase() || "?"}
            </span>
            <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-x-2 text-sm">
                    <b>{comment.authorName}</b>
                    <span className="text-xs text-[#aaa5bd]">{timeAgo(comment.createdAt)}{comment.edited ? " · edited" : ""}</span>
                    {comment.commentType && comment.commentType !== "COMMENT" && (
                        <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${TYPE_BADGE[comment.commentType] || ""}`}>
                            {typeLabel(comment.commentType)}
                        </span>
                    )}
                    {optionName && (
                        <span className="rounded-full bg-[#f1eefb] px-2 py-0.5 text-xs font-semibold text-[#6957e8]">on {optionName}</span>
                    )}
                </p>
                <p className={`mt-1 whitespace-pre-wrap break-words text-sm ${comment.deleted ? "italic text-[#aaa5bd]" : "text-[#3a3955]"}`}>
                    {comment.content}
                </p>
                {!comment.deleted && (
                    <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold text-[#85849c]">
                        <button type="button" onClick={() => like(comment)} aria-pressed={comment.likedByMe}
                                className={comment.likedByMe ? "text-[#d5522f]" : "hover:text-[#6957e8]"}>
                            {comment.likedByMe ? "♥" : "♡"} {comment.likeCount}
                        </button>
                        <button type="button" onClick={() => reply(comment)} className="hover:text-[#6957e8]">Reply</button>
                        {mine && <button type="button" onClick={() => startEdit(comment)} className="hover:text-[#6957e8]">Edit</button>}
                        {comment.canDelete && (
                            <button type="button" onClick={() => remove(comment)} className="hover:text-red-500">
                                {mine ? "Delete" : "Remove"}
                            </button>
                        )}
                        {!mine && <button type="button" onClick={() => report(comment)} className="hover:text-red-500">Report</button>}
                    </p>
                )}
            </div>
        </div>
    );
}

/* The discussion on a decision: comments, replies, likes, edit, delete and report. */
export default function Comments({ decisionId, options = [] }) {
    const [threads, setThreads] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [text, setText] = useState("");
    const [optionId, setOptionId] = useState("");
    const [commentType, setCommentType] = useState("COMMENT");
    const [filter, setFilter] = useState("ALL");
    // Only site admins/moderators are offered "Expert recommendation" (community admins can type it via the backend rules).
    const roles = accountRoles(session.user());
    const canExpert = roles.includes("ADMIN") || roles.includes("MODERATOR");
    const typeChoices = TYPES.filter((t) => t.value !== "EXPERT_RECOMMENDATION" || canExpert);
    const [posting, setPosting] = useState(false);
    const [composer, setComposer] = useState(null); // { mode: "reply" | "edit" | "report", comment, text }

    const load = useCallback(async () => {
        try {
            setThreads(await commentApi.list(decisionId));
            setError("");
        } catch (e) {
            setError(errorMessage(e));
        } finally {
            setLoading(false);
        }
    }, [decisionId]);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- loading data from the backend on page open
        load();
    }, [load]);

    const visibleThreads = filter === "ALL" ? threads : threads.filter((t) => t.commentType === filter);
    const total = threads.reduce((sum, t) => sum + (t.deleted ? 0 : 1) + t.replies.filter((r) => !r.deleted).length, 0);

    const attempt = async (action, doneText) => {
        setError("");
        setNotice("");
        try {
            await action();
            if (doneText) setNotice(doneText);
            await load();
            return true;
        } catch (e) {
            setError(errorMessage(e));
            return false;
        }
    };

    const post = async (e) => {
        e.preventDefault();
        if (!text.trim() || posting) return;
        setPosting(true);
        const ok = await attempt(
            () => commentApi.create(decisionId, { content: text.trim(), optionId: optionId || null, commentType }),
            "Comment posted."
        );
        if (ok) {
            setText("");
            setOptionId("");
            setCommentType("COMMENT");
        }
        setPosting(false);
    };

    const submitComposer = async (e) => {
        e.preventDefault();
        const value = composer.text.trim();
        if (!value) return;
        const { mode, comment } = composer;
        const ok = await attempt(
            () =>
                mode === "reply"
                    ? commentApi.create(decisionId, { content: value, parentId: comment.id })
                    : mode === "edit"
                        ? commentApi.update(comment.id, value)
                        : commentApi.report(comment.id, value),
            mode === "report" ? "Thank you. The moderators will review this comment." : mode === "edit" ? "Comment updated." : "Reply posted."
        );
        if (ok) setComposer(null);
    };

    const actions = {
        reply: (comment) => setComposer({ mode: "reply", comment, text: "" }),
        startEdit: (comment) => setComposer({ mode: "edit", comment, text: comment.content }),
        report: (comment) => setComposer({ mode: "report", comment, text: "" }),
        remove: (comment) => {
            if (window.confirm("Remove this comment?")) attempt(() => commentApi.remove(comment.id), "Comment removed.");
        },
        like: (comment) => attempt(() => (comment.likedByMe ? commentApi.unlike(comment.id) : commentApi.like(comment.id))),
    };

    const composerFor = (comment) =>
        composer && composer.comment.id === comment.id ? (
            <form onSubmit={submitComposer} className="mt-3 flex gap-2">
                <input autoFocus value={composer.text} onChange={(e) => setComposer({ ...composer, text: e.target.value })}
                       maxLength={composer.mode === "report" ? 300 : 2000}
                       placeholder={composer.mode === "report" ? "Why are you reporting this comment?" : composer.mode === "edit" ? "Edit your comment" : "Write a reply"}
                       className="min-w-0 flex-1 rounded-lg border bg-white px-3 py-2 text-sm outline-none focus:border-[#6957e8]" />
                <button className="rounded-lg bg-[#6957e8] px-4 py-2 text-sm font-semibold text-white">
                    {composer.mode === "report" ? "Report" : composer.mode === "edit" ? "Save" : "Reply"}
                </button>
                <button type="button" onClick={() => setComposer(null)} className="rounded-lg border px-3 py-2 text-sm font-semibold">Cancel</button>
            </form>
        ) : null;

    return (
        <section className="mt-6 rounded-3xl border bg-white p-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xl font-semibold">Discussion</h2>
                <span className="text-sm text-[#85849c]">{total} comment{total === 1 ? "" : "s"}</span>
            </div>

            <form onSubmit={post} className="mt-5">
                <textarea value={text} onChange={(e) => setText(e.target.value)} rows="3" maxLength={2000}
                          placeholder="Share your thoughts on this decision..."
                          className="w-full resize-none rounded-xl border px-4 py-3 text-sm outline-none focus:border-[#6957e8]" />
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                    <select value={optionId} onChange={(e) => setOptionId(e.target.value)}
                            className="rounded-lg border bg-white px-3 py-2 text-sm">
                        <option value="">About the whole decision</option>
                        {options.map((o) => <option key={o.id} value={o.id}>About: {o.name}</option>)}
                    </select>
                    <select value={commentType} onChange={(e) => setCommentType(e.target.value)} aria-label="Type of comment"
                            className="rounded-lg border bg-white px-3 py-2 text-sm">
                        {typeChoices.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                    </select>
                    <div className="flex items-center gap-3">
                        <span className="text-xs text-[#aaa5bd]">{text.length}/2000</span>
                        <button disabled={!text.trim() || posting}
                                className="rounded-xl bg-[#6957e8] px-5 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:bg-[#cfcaf3]">
                            {posting ? "Posting..." : "Post comment"}
                        </button>
                    </div>
                </div>
            </form>

            <div className="mt-5 flex flex-wrap gap-2" role="tablist" aria-label="Filter comments">
                {[{ value: "ALL", label: "All" }, ...TYPES.slice(1)].map((t) => (
                    <button key={t.value} type="button" onClick={() => setFilter(t.value)} aria-pressed={filter === t.value}
                            className={`rounded-full px-4 py-1.5 text-xs font-semibold ${filter === t.value ? "bg-[#6957e8] text-white" : "border bg-white text-[#6b6a85]"}`}>
                        {t.label}
                    </button>
                ))}
            </div>

            {notice && <p className="mt-4 rounded-xl bg-purple-50 p-3 text-sm text-[#6957e8]">{notice}</p>}
            {error && <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-600">{error}</p>}

            {loading ? (
                <p className="mt-6 text-sm text-[#85849c]">Loading comments...</p>
            ) : visibleThreads.length === 0 ? (
                <p className="mt-6 text-sm text-[#85849c]">
                    {filter === "ALL" ? "No comments yet. Be the first to start the discussion." : "No comments of this type yet."}
                </p>
            ) : (
                <ul className="mt-6 divide-y">
                    {visibleThreads.map((thread) => (
                        <li key={thread.id} className="py-5">
                            <CommentItem comment={thread} options={options} actions={actions} />
                            {composerFor(thread)}
                            {thread.replies.length > 0 && (
                                <div className="ml-12 mt-2 border-l-2 border-[#f1eefb] pl-4">
                                    {thread.replies.map((r) => (
                                        <div key={r.id}>
                                            <CommentItem comment={r} options={options} actions={actions} isReply />
                                            {composerFor(r)}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}
