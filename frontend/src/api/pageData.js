import { communityApi, decisionApi, pollApi } from "./index";
import { getCached, prefetch, setCached } from "./pageCache";

/* One place that knows how to load the data of each page. Pages use these to open with the last
   result at once (pageCache) and refresh in the background; the menu and the cards use `prefetch`
   to start loading before the click. Calls that do not depend on each other run together. */

export const decisionKey = (id) => `decision:${id}`;
export const communityKey = (id) => `community:${id}`;

export async function fetchDecisionBundle(id) {
    const [decision, comparison, polls] = await Promise.all([
        decisionApi.get(id),
        decisionApi.comparison(id),
        pollApi.forDecision(id).catch(() => []),
    ]);
    return { decision, comparison, polls };
}

export async function fetchPollsPage() {
    const decisionsRequest = decisionApi.list();
    try {
        // One request returns every poll with its decision title.
        const [decisions, items] = await Promise.all([decisionsRequest, pollApi.all()]);
        const polls = items.map((item) => ({ ...item.poll, decisionTitle: item.decisionTitle }));
        return { decisions, polls };
    } catch {
        // Older backend without GET /api/polls: ask for every decision's polls instead.
        const decisions = await decisionsRequest;
        const groups = await Promise.all(
            decisions.map((d) =>
                pollApi
                    .forDecision(d.id)
                    .then((list) => list.map((p) => ({ ...p, decisionTitle: d.title })))
                    .catch(() => [])
            )
        );
        const polls = groups.flat().sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
        return { decisions, polls };
    }
}

export async function fetchCommunityBundle(id) {
    // Members and decisions are only visible to members of private communities; ignore a refusal quietly.
    const [community, members, decisions] = await Promise.all([
        communityApi.get(id),
        communityApi.members(id).catch(() => []),
        communityApi.decisions(id).catch(() => []),
    ]);
    return { community, members, decisions };
}

export const prefetchDecision = (id) => prefetch(decisionKey(id), () => fetchDecisionBundle(id));
export const prefetchCommunity = (id) => prefetch(communityKey(id), () => fetchCommunityBundle(id));
export const prefetchPolls = () => prefetch("polls-page", fetchPollsPage);
export const prefetchCommunities = () => prefetch("communities", () => communityApi.list());

export { getCached, setCached };

/** Props that start loading when the mouse is over, a finger touches or the keyboard focuses an element. */
export const warmOn = (start) => ({ onMouseEnter: start, onFocus: start, onTouchStart: start, onPointerDown: start });
