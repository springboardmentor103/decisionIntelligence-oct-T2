import client, { session } from "./client";

// Every backend answer looks like { success, message, data }. These helpers return only `data`.
const unwrap = (promise) => promise.then((res) => res.data.data);

/* ---------- allowed values (must match the backend enums) ---------- */
export const CATEGORIES = [
    { value: "CAREER", label: "Career" },
    { value: "EDUCATION", label: "Education" },
    { value: "TECHNOLOGY", label: "Technology" },
    { value: "TRAVEL", label: "Travel" },
    { value: "FINANCE", label: "Finance" },
    { value: "LIFESTYLE", label: "Lifestyle" },
    { value: "HEALTH", label: "Health" },
    { value: "ENTERTAINMENT", label: "Entertainment" },
    { value: "OTHER", label: "Other" },
];

export const categoryLabel = (value) =>
    CATEGORIES.find((c) => c.value === value)?.label || value || "Other";

export const statusLabel = (value) =>
    ({ DRAFT: "Draft", ACTIVE: "Active", CLOSED: "Closed", DECIDED: "Decided", OPEN: "Open" }[value] || value);

/* ---------- auth ---------- */
export const authApi = {
    register: async (fullName, email, password, confirmPassword) => {
        const data = await unwrap(client.post("/auth/register", { fullName, email, password, confirmPassword }));
        session.save(data);
        return data;
    },
    login: async (email, password) => {
        const data = await unwrap(client.post("/auth/login", { email, password }));
        session.save(data);
        return data;
    },
    google: async (idToken) => {
        const data = await unwrap(client.post("/auth/google", { idToken }));
        session.save(data);
        return data;
    },
    logout: async () => {
        try {
            await client.post("/auth/logout", { refreshToken: session.refreshToken() });
        } catch {
            /* even if the server call fails, we still log out locally */
        }
        session.clear();
    },
    me: () => unwrap(client.get("/users/me")),
    updateMe: (body) => unwrap(client.put("/users/me", body)),
};

/* ---------- decisions ---------- */
export const decisionApi = {
    list: (params) => unwrap(client.get("/decisions", { params })),
    get: (id) => unwrap(client.get(`/decisions/${id}`)),
    create: (body) => unwrap(client.post("/decisions", body)),
    remove: (id) => unwrap(client.delete(`/decisions/${id}`)),
    setStatus: (id, status) => unwrap(client.patch(`/decisions/${id}/status`, { status })),
    addOption: (id, name) => unwrap(client.post(`/decisions/${id}/options`, { name })),
    defaultCriteria: (id) => unwrap(client.post(`/decisions/${id}/criteria/defaults`)),
    saveScores: (id, optionId, scores) =>
        unwrap(client.put(`/decisions/${id}/options/${optionId}/scores`, { scores })),
    comparison: (id) => unwrap(client.get(`/decisions/${id}/comparison`)),
    update: (id, body) => unwrap(client.put(`/decisions/${id}`, body)),
    saved: () => unwrap(client.get("/decisions/saved")),
    save: (id) => unwrap(client.post(`/decisions/${id}/save`)),
    unsave: (id) => unwrap(client.delete(`/decisions/${id}/save`)),
    addProCon: (id, optionId, kind, content) =>
        unwrap(client.post(`/decisions/${id}/options/${optionId}/pros-cons`, { kind, content })),
    removeProCon: (id, optionId, itemId) =>
        unwrap(client.delete(`/decisions/${id}/options/${optionId}/pros-cons/${itemId}`)),
};

/* ---------- polls ---------- */
export const pollApi = {
    forDecision: (decisionId) => unwrap(client.get(`/decisions/${decisionId}/polls`)),
    create: (decisionId, body) => unwrap(client.post(`/decisions/${decisionId}/polls`, body)),
    vote: (pollId, body) => unwrap(client.post(`/polls/${pollId}/votes`, body)),
    results: (pollId) => unwrap(client.get(`/polls/${pollId}/results`)),
    close: (pollId) => unwrap(client.post(`/polls/${pollId}/close`)),
};

/* ---------- communities ---------- */
export const communityApi = {
    list: (params) => unwrap(client.get("/communities", { params })),
    create: (body) => unwrap(client.post("/communities", body)),
    join: (id) => unwrap(client.post(`/communities/${id}/join`)),
    leave: (id) => unwrap(client.delete(`/communities/${id}/leave`)),
    get: (id) => unwrap(client.get(`/communities/${id}`)),
    members: (id) => unwrap(client.get(`/communities/${id}/members`)),
    decisions: (id) => unwrap(client.get(`/communities/${id}/decisions`)),
    setMemberRole: (id, userId, role) => unwrap(client.patch(`/communities/${id}/members/${userId}/role`, { role })),
    removeMember: (id, userId) => unwrap(client.delete(`/communities/${id}/members/${userId}`)),
};

/* ---------- notifications (Milestone 3) ---------- */
export const notificationApi = {
    list: (unreadOnly = false) => unwrap(client.get("/notifications", { params: { unreadOnly } })),
    unreadCount: () => unwrap(client.get("/notifications/unread-count")).then((r) => r.unread),
    markRead: (id) => unwrap(client.patch(`/notifications/${id}/read`)),
    markAllRead: () => unwrap(client.patch("/notifications/read-all")),
    remove: (id) => unwrap(client.delete(`/notifications/${id}`)),
};

/* ---------- comments, moderation, admin and analytics (Milestone 3) ---------- */
export const commentApi = {
    list: (decisionId) => unwrap(client.get(`/decisions/${decisionId}/comments`)),
    create: (decisionId, body) => unwrap(client.post(`/decisions/${decisionId}/comments`, body)),
    update: (id, content) => unwrap(client.put(`/comments/${id}`, { content })),
    remove: (id) => unwrap(client.delete(`/comments/${id}`)),
    like: (id) => unwrap(client.post(`/comments/${id}/like`)),
    unlike: (id) => unwrap(client.delete(`/comments/${id}/like`)),
    report: (id, reason) => unwrap(client.post(`/comments/${id}/report`, { reason })),
};

export const moderationApi = {
    reports: (status) => unwrap(client.get("/moderation/reports", { params: status ? { status } : {} })),
    resolve: (id, action) => unwrap(client.post(`/moderation/reports/${id}/resolve`, { action })),
    auditLogs: (action) => unwrap(client.get("/admin/audit-logs", { params: action ? { action } : {} })),
};

export const adminApi = {
    users: () => unwrap(client.get("/admin/users")),
    setRole: (id, role) => unwrap(client.patch(`/admin/users/${id}/role`, { role })),
};

export const analyticsApi = {
    me: () => unwrap(client.get("/analytics/me")),
    decision: (id) => unwrap(client.get(`/analytics/decisions/${id}`)),
    community: (id) => unwrap(client.get(`/analytics/communities/${id}`)),
    platform: () => unwrap(client.get("/analytics/platform")),
};

/** Account roles of the logged-in user, e.g. ["USER", "ADMIN"]. */
export const accountRoles = (user) => (user?.roles || []).map((r) => String(r).replace("ROLE_", ""));
