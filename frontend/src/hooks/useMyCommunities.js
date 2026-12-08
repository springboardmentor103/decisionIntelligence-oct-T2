import { useEffect, useState } from "react";
import { communityApi } from "../api";

/* Communities the logged-in user belongs to; null while loading. */
export function useMyCommunities() {
    const [communities, setCommunities] = useState(null);
    useEffect(() => {
        communityApi.list({ scope: "mine" }).then(setCommunities).catch(() => setCommunities([]));
    }, []);
    return communities;
}
