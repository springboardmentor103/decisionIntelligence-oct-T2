// The server sends UTC time without a "Z". Add it so the browser shows the local time zone.
export const toDate = (value) => new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(value) ? value : `${value}Z`);

export function timeAgo(value) {
    if (!value) return "";
    const seconds = Math.max(0, Math.round((Date.now() - toDate(value).getTime()) / 1000));
    if (seconds < 60) return "Just now";
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes} min ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours} hr ago`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days} day${days > 1 ? "s" : ""} ago`;
    return toDate(value).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

export const formatDate = (value) =>
    value ? toDate(value).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : "";
