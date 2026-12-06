import { useEffect, useMemo, useState } from "react";
import { accountRoles, analyticsApi, categoryLabel, communityApi, decisionApi, statusLabel } from "../api";
import { errorMessage, session } from "../api/client";
import { BarList, DayBars, Kpi, Panel } from "../components/StatBlocks";
import WorkspaceLayout from "../components/WorkspaceLayout";
import { getCached, setCached } from "../api/pageCache";

/* Analytics: my activity, one decision, one community and (for admins) the whole platform. */
export default function Analytics() {
    const isAdmin = accountRoles(session.user()).includes("ADMIN");
    const tabs = useMemo(
        () => [["me", "My activity"], ["decision", "Decision insights"], ["community", "Community insights"], ...(isAdmin ? [["platform", "Platform"]] : [])],
        [isAdmin]
    );
    const [tab, setTab] = useState("me");

    return (
        <WorkspaceLayout>
            <header>
                <h1 className="text-3xl font-semibold">Analytics</h1>
                <p className="mt-3 text-[#85849c]">See how your decisions, polls and discussions are performing.</p>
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
                {tab === "me" && <MyActivity />}
                {tab === "decision" && <DecisionInsights />}
                {tab === "community" && <CommunityInsights />}
                {tab === "platform" && isAdmin && <PlatformInsights />}
            </div>
        </WorkspaceLayout>
    );
}

/* Loads one analytics call. Shows the last result straight away (if any) and refreshes it in the background. */
function useAnalytics(load, key) {
    const [state, setState] = useState({ key: null, data: null, error: "" });
    useEffect(() => {
        if (!key) return undefined;
        let active = true;
        load()
            .then((data) => {
                setCached(key, data);
                if (active) setState({ key, data, error: "" });
            })
            .catch((e) => active && setState({ key, data: null, error: errorMessage(e) }));
        return () => {
            active = false;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [key]);
    if (state.key === key) return { data: state.data, error: state.error, loading: false };
    const cached = key ? getCached(key) : undefined;
    if (cached) return { data: cached, error: "", loading: false };
    return { data: null, error: "", loading: Boolean(key) };
}

function Status({ loading, error, children }) {
    if (loading) {
        return (
            <div className="animate-pulse" aria-label="Loading analytics">
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    {[0, 1, 2, 3].map((i) => <div key={i} className="h-28 rounded-3xl border bg-white" />)}
                </div>
                <div className="mt-5 h-56 rounded-3xl border bg-white" />
            </div>
        );
    }
    if (error) return <p className="rounded-xl bg-red-50 p-4 text-sm text-red-600">{error}</p>;
    return children;
}

function MyActivity() {
    const { data, error, loading } = useAnalytics(analyticsApi.me, "me");
    return (
        <Status loading={loading} error={error}>
            {data && (
                <>
                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                        <Kpi label="My decisions" value={data.decisionsTotal} />
                        <Kpi label="Polls created" value={data.pollsCreated} />
                        <Kpi label="Polls voted in" value={data.pollsVoted} />
                        <Kpi label="Comments posted" value={data.commentsPosted} />
                        <Kpi label="Saved decisions" value={data.savedDecisions} />
                        <Kpi label="Unread notifications" value={data.unreadNotifications} />
                    </div>
                    <div className="mt-6 grid gap-6 xl:grid-cols-[1.4fr_1fr]">
                        <Panel title="Activity in the last 14 days"><DayBars days={data.activityLast14Days} label="actions" /></Panel>
                        <Panel title="My decisions by status">
                            <BarList items={data.decisionsByStatus} format={statusLabel} empty="You have no decisions yet." />
                        </Panel>
                    </div>
                    <Panel title="My decisions by category" className="mt-6">
                        <BarList items={data.decisionsByCategory} format={categoryLabel} empty="You have no decisions yet." />
                    </Panel>
                </>
            )}
        </Status>
    );
}

function DecisionInsights() {
    const [decisions, setDecisions] = useState(null);
    const [selected, setSelected] = useState("");
    const [loadError, setLoadError] = useState("");

    useEffect(() => {
        decisionApi.list({ scope: "mine" })
            .then((list) => {
                setDecisions(list);
                if (list.length > 0) setSelected(list[0].id);
            })
            .catch((e) => {
                setDecisions([]);
                setLoadError(errorMessage(e));
            });
    }, []);

    const { data, error, loading } = useAnalytics(() => analyticsApi.decision(selected), selected);

    if (decisions === null) return <p className="text-[#85849c]">Loading...</p>;
    if (loadError) return <p className="rounded-xl bg-red-50 p-4 text-sm text-red-600">{loadError}</p>;
    if (decisions.length === 0) return <p className="text-[#85849c]">Create a decision first to see its insights.</p>;

    return (
        <>
            <label className="block text-sm font-semibold">
                Decision
                <select value={selected} onChange={(e) => setSelected(e.target.value)}
                        className="mt-2 block w-full max-w-md rounded-xl border bg-white px-4 py-3 font-normal">
                    {decisions.map((d) => <option key={d.id} value={d.id}>{d.title}</option>)}
                </select>
            </label>
            <div className="mt-6">
                <Status loading={loading} error={error}>
                    {data && (
                        <>
                            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                                <Kpi label="Status" value={statusLabel(data.status)} hint={`${data.optionCount} options`} />
                                <Kpi label="Polls" value={data.pollCount} hint={`${data.openPolls} open`} />
                                <Kpi label="Votes across polls" value={data.totalVotersAcrossPolls} />
                                <Kpi label="Saved by" value={data.savedCount} hint="people" />
                                <Kpi label="Comments" value={data.commentCount} hint={`${data.replyCount} replies`} />
                                <Kpi label="People commenting" value={data.commenterCount} />
                                <Kpi label="Comment likes" value={data.likeCount} />
                            </div>
                            <div className="mt-6 grid gap-6 xl:grid-cols-[1.4fr_1fr]">
                                <Panel title="Polls on this decision">
                                    {data.polls.length === 0 ? (
                                        <p className="text-sm text-[#85849c]">No polls yet.</p>
                                    ) : (
                                        <div className="overflow-x-auto">
                                            <table className="w-full min-w-[420px] text-left text-sm">
                                                <thead>
                                                    <tr className="border-b text-[#85849c]">
                                                        <th className="py-2 pr-3">Question</th>
                                                        <th className="py-2 pr-3">Status</th>
                                                        <th className="py-2 pr-3">Voters</th>
                                                        <th className="py-2">Leading</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {data.polls.map((p) => (
                                                        <tr key={p.pollId} className="border-b last:border-0">
                                                            <td className="py-3 pr-3 font-medium">{p.question}</td>
                                                            <td className="py-3 pr-3">{statusLabel(p.status)}</td>
                                                            <td className="py-3 pr-3">{p.voters}</td>
                                                            <td className="py-3">{p.leadingOption || "-"}</td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    )}
                                </Panel>
                                <Panel title="Comments in the last 14 days"><DayBars days={data.commentsLast14Days} label="comments" /></Panel>
                            </div>
                        </>
                    )}
                </Status>
            </div>
        </>
    );
}

function CommunityInsights() {
    const [communities, setCommunities] = useState(null);
    const [selected, setSelected] = useState("");

    useEffect(() => {
        // Only community admins and moderators may see these numbers.
        communityApi.list({ scope: "mine" })
            .then((list) => {
                const managed = list.filter((c) => c.myRole === "ADMIN" || c.myRole === "MODERATOR");
                setCommunities(managed);
                if (managed.length > 0) setSelected(managed[0].id);
            })
            .catch(() => setCommunities([]));
    }, []);

    const { data, error, loading } = useAnalytics(() => analyticsApi.community(selected), selected);

    if (communities === null) return <p className="text-[#85849c]">Loading...</p>;
    if (communities.length === 0) {
        return <p className="text-[#85849c]">Community insights are available for communities where you are an admin or moderator.</p>;
    }

    return (
        <>
            <label className="block text-sm font-semibold">
                Community
                <select value={selected} onChange={(e) => setSelected(e.target.value)}
                        className="mt-2 block w-full max-w-md rounded-xl border bg-white px-4 py-3 font-normal">
                    {communities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
            </label>
            <div className="mt-6">
                <Status loading={loading} error={error}>
                    {data && (
                        <>
                            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                                <Kpi label="Members" value={data.memberCount} />
                                <Kpi label="Decisions" value={data.decisionCount} />
                                <Kpi label="Polls" value={data.pollCount} />
                                <Kpi label="Comments" value={data.commentCount} />
                            </div>
                            <div className="mt-6 grid gap-6 xl:grid-cols-3">
                                <Panel title="Members by role"><BarList items={data.membersByRole} /></Panel>
                                <Panel title="Decisions by status"><BarList items={data.decisionsByStatus} format={statusLabel} /></Panel>
                                <Panel title="Most discussed decisions">
                                    <BarList items={data.mostDiscussedDecisions} empty="No comments yet." />
                                </Panel>
                            </div>
                        </>
                    )}
                </Status>
            </div>
        </>
    );
}

function PlatformInsights() {
    const { data, error, loading } = useAnalytics(analyticsApi.platform, "platform");
    return (
        <Status loading={loading} error={error}>
            {data && (
                <>
                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                        <Kpi label="Users" value={data.totalUsers} hint={`${data.newUsersLast7Days} new this week`} />
                        <Kpi label="Communities" value={data.totalCommunities} />
                        <Kpi label="Decisions" value={data.totalDecisions} />
                        <Kpi label="Polls" value={data.totalPolls} />
                        <Kpi label="Polls voted (all users)" value={data.totalVotesCast} />
                        <Kpi label="Comments" value={data.totalComments} />
                        <Kpi label="Open reports" value={data.openReports} />
                    </div>
                    <div className="mt-6 grid gap-6 xl:grid-cols-[1.4fr_1fr]">
                        <Panel title="Sign-ups in the last 14 days"><DayBars days={data.signupsLast14Days} label="sign-ups" /></Panel>
                        <Panel title="Decisions by status"><BarList items={data.decisionsByStatus} format={statusLabel} /></Panel>
                    </div>
                    <Panel title="Decisions by category" className="mt-6">
                        <BarList items={data.decisionsByCategory} format={categoryLabel} />
                    </Panel>
                </>
            )}
        </Status>
    );
}
