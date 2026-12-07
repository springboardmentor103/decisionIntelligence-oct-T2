import { session } from "./client";

/* Remembers the last result of a page so it opens instantly on a repeat visit.
   Pages still refresh their data in the background. Kept separately per logged-in user. */
const store = new Map();
const keyFor = (key) => `${session.user()?.id || "anon"}:${key}`;

export const getCached = (key) => store.get(keyFor(key));
export const setCached = (key, data) => store.set(keyFor(key), data);
export const clearCached = (key) => store.delete(keyFor(key));

/** Start loading a page's data early (e.g. when the mouse is over its menu item). */
export function prefetch(key, load) {
    if (store.has(keyFor(key))) return;
    load().then((data) => setCached(key, data)).catch(() => {});
}
