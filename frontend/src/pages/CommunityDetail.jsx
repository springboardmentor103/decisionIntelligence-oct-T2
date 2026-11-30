import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { accountRoles } from "../api";
import WorkspaceLayout from "../components/WorkspaceLayout";
import { categoryLabel, communityApi, statusLabel } from "../api";
import { errorMessage, session } from "../api/client";

/* One community: its details, members and the decisions shared with it. */
export default function CommunityDetail() {
    const { id } = useParams();
    const [community, setCommunity] = useState(null);
    const [members, setMembers] = useState([]);
    const [decisions, setDecisions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const load = useCallback(async () => {
        try {
            const c = await communityApi.get(id);
            setCommunity(c);
            // Members and decisions are only visible to members of private communities; ignore a refusal quietly.
            setMembers(await communityApi.members(id).catch(() => []));
            setDecisions(await communityApi.decisions(id).catch(() => []));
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

    if (loading) return <WorkspaceLayout><p className="text-[#85849c]">Loading...</p></WorkspaceLayout>;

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
                    <p className="mt-3 text-sm text-[#85849c]">
                        {community.memberCount} members · {community.privateCommunity ? "Private" : "Public"} · by {community.creatorName}
                    </p>
                </div>
                <button onClick={toggle}
                        className={`rounded-xl px-6 py-3 font-semibold ${joined ? "border bg-white" : "bg-[#6957e8] text-white"}`}>
                    {joined ? (community.myRole === "ADMIN" ? "Admin · Leave" : "Joined · Leave") : "Join community"}
                </button>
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
                                        <span className="text-xs text-white/60">{m.role}</span>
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
        </WorkspaceLayout>
    );
}
