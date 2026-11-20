import { categoryLabel, communityApi, decisionApi, pollApi, statusLabel } from "./index";

/* Loads the user's own decisions with their polls and live poll results (used by Dashboard and Reports). */
export async function loadMyPollResults() {
    const decisions = await decisionApi.list({ scope: "mine" });
    const rows = [];
    for (const decision of decisions.filter((d) => d.status !== "DRAFT")) {
        const polls = await pollApi.forDecision(decision.id).catch(() => []);
        for (const poll of polls) {
            const results = await pollApi.results(poll.id).catch(() => null);
            if (results) rows.push({ decision, poll, results });
        }
    }
    return { decisions, rows };
}

export async function decisionReportRows() {
    const decisions = await decisionApi.list({ scope: "mine" });
    const rows = [["Decision", "Category", "Status", "Visibility", "Options", "Ranking winner", "Top score %"]];
    for (const d of decisions) {
        const c = await decisionApi.comparison(d.id).catch(() => null);
        const winner = c?.options?.find((o) => o.optionId === c.winnerOptionId);
        const top = c?.options?.length ? Math.max(...c.options.map((o) => o.scorePercent)) : "";
        rows.push([d.title, categoryLabel(d.category), statusLabel(d.status), d.visibility, d.optionCount, winner?.name || "-", top]);
    }
    return rows;
}

export async function pollReportRows() {
    const { rows: data } = await loadMyPollResults();
    const rows = [["Decision", "Poll question", "Poll type", "Status", "Option", "Votes", "Percent", "Average rating"]];
    for (const { decision, poll, results } of data) {
        for (const o of results.options) {
            rows.push([decision.title, poll.question, poll.pollType, statusLabel(results.status), o.label, o.voteCount, o.percentage ?? "", o.averageRating ?? ""]);
        }
    }
    return rows;
}

export async function analyticsReportRows() {
    const { rows: data } = await loadMyPollResults();
    const rows = [["Decision", "Poll question", "Voters", "Total votes", "Leading option(s)"]];
    for (const { decision, poll, results } of data) {
        const leaders = results.options.filter((o) => results.leadingOptionIds.includes(o.optionId)).map((o) => o.label).join(" / ");
        rows.push([decision.title, poll.question, results.totalVoters, results.totalVotes, leaders || "-"]);
    }
    return rows;
}

export async function communityReportRows() {
    const communities = await communityApi.list();
    const rows = [["Community", "Category", "Type", "Members", "Created by", "Your role"]];
    for (const c of communities) {
        rows.push([c.name, categoryLabel(c.category), c.privateCommunity ? "Private" : "Public", c.memberCount, c.creatorName, c.myRole || "-"]);
    }
    return rows;
}
