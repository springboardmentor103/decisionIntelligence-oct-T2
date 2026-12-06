import { useCallback, useEffect, useState } from "react";
import { communityKey, fetchCommunityBundle, getCached, setCached } from "../api/pageData";
import { Link, useNavigate, useParams } from "react-router-dom";
import InviteBox from "../components/InviteBox";
import { accountRoles } from "../api";
import WorkspaceLayout from "../components/WorkspaceLayout";
import { categoryLabel, communityApi, statusLabel } from "../api";
import { errorMessage, session } from "../api/client";

const ROLE_LABEL = { ADMIN: "Admin", MODERATOR: "Moderator", MEMBER: "Member" };

/* One community: its details, members and the decisions shared with it. */
export default function CommunityDetail() {
    const { id } = useParams();
    const navigate = useNavigate();
    // Open with the last loaded data at once (if any) and refresh it in the background.
    const cached = getCached(communityKey(id));
    const [community, setCommunity] = useState(cached?.community || null);
    const [members, setMembers] = useState(cached?.members || []);
    const [decisions, setDecisions] = useState(cached?.decisions || []);
    const [loading, setLoading] = useState(!cached);
    const [error, setError] = useState("");

    const load = useCallback(async () => {
        try {
            const bundle = await fetchCommunityBundle(id);
            setCached(communityKey(id), bundle);
            setCommunity(bundle.community);
            setMembers(bundle.members);
            setDecisions(bundle.decisions);
        } catch (e) {
            setError(errorMessage(e));
        } finally {
            setLoading(false);
        }
    }, [id]);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- loading data from the backend on page open
        load();
    }, [load]);

    const toggle = async () => {
        // Leaving is easy to hit by accident, so ask first. Joining needs no confirmation.
        if (community.myRole && !window.confirm(`Leave "${community.name}"?`)) return;
        setError("");
        try {
            if (community.myRole) await communityApi.leave(id);
            else await communityApi.join(id);
            await load();
        } catch (e) {
            setError(errorMessage(e));
        }
    };

    const changeRole = async (member, role) => {
        setError("");
        try {
            await communityApi.setMemberRole(id, member.userId, role);
            await load();
        } catch (e) {
            setError(errorMessage(e));
        }
    };

    const deleteCommunity = async () => {
        if (!window.confirm(`Delete "${community.name}"? Members are removed. Decisions shared here are kept as private decisions.`)) return;
        setError("");
        try {
            await communityApi.remove(id);
            navigate("/communities");
        } catch (e) {
            setError(errorMessage(e));
        }
    };

    const removeMember = async (member) => {
        if (!window.confirm(`Remove ${member.fullName} from this community?`)) return;
        setError("");
        try {
            await communityApi.removeMember(id, member.userId);
            await load();
        } catch (e) {
            setError(errorMessage(e));
        }
    };

    if (loading) {
        return (
            <WorkspaceLayout>
                <div className="animate-pulse" aria-label="Loading community">
                    <div className="h-8 w-1/2 rounded-xl bg-white" />
                    <div className="mt-8 h-40 rounded-3xl border bg-white" />
                    <div className="mt-6 h-64 rounded-3xl border bg-white" />
                </div>
            </WorkspaceLayout>
        );
    }

    if (!community) {
        return (
            <WorkspaceLayout>
                <p className="rounded-xl bg-red-50 p-4 text-sm text-red-600">{error || "Community not found."}</p>
                <Link to="/communities" className="mt-4 inline-block text-[#6957e8]">← Back to communities</Link>
            </WorkspaceLayout>
        );
    }

    const joined = Boolean(community.myRole);
    const me = session.user();
    const siteAdmin = accountRoles(me).includes("ADMIN");
    const canChangeRoles = community.myRole === "ADMIN" || siteAdmin;
    const canRemove = community.myRole === "ADMIN" || community.myRole === "MODERATOR" || siteAdmin;
    const canDelete = community.creatorId === me?.id || siteAdmin;
    // The creator cannot leave their own community (the backend refuses), so don't offer the button.
    const isCreator = community.creatorId === me?.id;

    return (
        <WorkspaceLayout>
            <Link to="/communities" className="text-sm font-semibold text-[#6957e8]">← Back to communities</Link>

            <header className="mt-4 flex flex-wrap items-start justify-between gap-4">
                <div>
                    <span className="rounded-lg bg-[#eeeaff] px-3 py-2 text-xs font-bold uppercase text-[#6957e8]">
                        {categoryLabel(community.category)}
                    </span>
                    <h1 className="mt-4 text-3xl font-semibold">{community.name}</h1>
                    {community.description && <p className="mt-3 max-w-2xl text-[#85849c]">{community.description}</p>}
                    <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-[#85849c]">
                        <span>👥 {community.memberCount} {community.memberCount === 1 ? "member" : "members"}</span>
                        <span>·</span>
                        <span>{community.privateCommunity ? "🔒 Private" : "🌐 Public"}</span>
                        <span>·</span>
                        <span>by {community.creatorName}</span>
                        {joined && (
                            <span className="ml-1 rounded-full bg-[#eeeaff] px-2.5 py-0.5 text-xs font-semibold text-[#6957e8]">
                                You: {ROLE_LABEL[community.myRole] || community.myRole}
                            </span>
                        )}
                    </p>
                </div>
                <div className="flex flex-wrap gap-3">
                    {!isCreator && (
                        <button onClick={toggle}
                                className={`rounded-xl px-6 py-3 font-semibold ${joined ? "border bg-white text-[#85849c] hover:bg-gray-50" : "bg-[#6957e8] text-white hover:bg-[#5846d4]"}`}>
                            {joined ? "Leave community" : "Join community"}
                        </button>
                    )}
                    {canDelete && (
                        <button onClick={deleteCommunity}
                                className="rounded-xl border border-red-200 bg-white px-6 py-3 font-semibold text-red-600 hover:bg-red-50">
                            Delete community
                        </button>
                    )}
                </div>
            </header>

            {error && <p className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-600">{error}</p>}

            <div className="mt-8 grid gap-6 lg:grid-cols-[1.3fr_1fr]">
                <section className="rounded-3xl border bg-white p-7">
                    <h2 className="text-xl font-semibold">Community decisions</h2>
                    {decisions.length === 0 && <p className="mt-4 text-[#85849c]">No decisions shared with this community yet.</p>}
                    <ul className="mt-4 divide-y">
                        {decisions.map((d) => (
                            <li key={d.id}>
                                <Link to={`/decisions/${d.id}`} className="flex items-center justify-between gap-3 py-4 hover:text-[#6957e8]">
                                    <span className="font-medium">{d.title}</span>
                                    <span className="text-sm text-[#85849c]">{statusLabel(d.status)} · {d.optionCount} options</span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                </section>

                <section className="rounded-3xl bg-[#100f24] p-7 text-white">
                    <h2 className="text-xl font-semibold">Members</h2>
                    {members.length === 0 && <p className="mt-4 text-white/60">Join to see the members.</p>}
                    <ul className="mt-5 space-y-4">
                        {members.map((m) => (
                            <li key={m.userId} className="flex items-center justify-between gap-3">
                                <span className="flex items-center gap-3">
                                    <span className="grid h-9 w-9 place-items-center rounded-full bg-[#6957e8] text-sm font-bold">
                                        {m.fullName?.[0]?.toUpperCase()}
                                    </span>
                                    {m.fullName}
                                </span>
                                <span className="flex items-center gap-2">
                                    {canChangeRoles && m.userId !== community.creatorId && m.userId !== me?.id ? (
                                        <select value={m.role} onChange={(e) => changeRole(m, e.target.value)}
                                                aria-label={`Role of ${m.fullName}`}
                                                className="rounded-lg bg-white/10 px-2 py-1 text-xs text-white">
                                            <option className="text-black" value="MEMBER">Member</option>
                                            <option className="text-black" value="MODERATOR">Moderator</option>
                                            <option className="text-black" value="ADMIN">Admin</option>
                                        </select>
                                    ) : (
                                        <span className="text-xs text-white/60">{ROLE_LABEL[m.role] || m.role}</span>
                                    )}
                                    {canRemove && m.userId !== community.creatorId && m.userId !== me?.id && (
                                        <button type="button" onClick={() => removeMember(m)} aria-label={`Remove ${m.fullName}`}
                                                className="rounded-lg px-2 py-1 text-xs text-red-300 hover:bg-white/10">
                                            Remove
                                        </button>
                                    )}
                                </span>
                            </li>
                        ))}
                    </ul>
                </section>
            </div>

            {canRemove && <InviteBox kind="community" targetId={id} />}
        </WorkspaceLayout>
    );
}