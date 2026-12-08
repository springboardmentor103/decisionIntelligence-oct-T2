import client, { rememberEmail, session } from "./client";
import { clearCached } from "./pageCache";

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
        rememberEmail(data?.user?.email || email);
        return data;
    },
    google: async (idToken) => {
        const data = await unwrap(client.post("/auth/google", { idToken }));
        session.save(data);
        rememberEmail(data?.user?.email);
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
    updateMe: (body) => unwrap(client.put("/users/me", body)).finally(() => clearCached("profile")),
    changePassword: (currentPassword, newPassword, confirmPassword) =>
        unwrap(client.put("/users/me/password", { currentPassword, newPassword, confirmPassword })),
    forgotPassword: (email) => unwrap(client.post("/auth/forgot-password", { email })),
    resetPassword: (token, newPassword, confirmPassword) =>
        unwrap(client.post("/auth/reset-password", { token, newPassword, confirmPassword })),
};

/* ---------- feedback ---------- */
export const feedbackApi = {
    send: (rating, category, message) => unwrap(client.post("/feedback", { rating, category, message })),
    mine: () => unwrap(client.get("/feedback/mine")),
};

/* ---------- decisions ---------- */
export const decisionApi = {
    list: (params) => unwrap(client.get("/decisions", { params })),
    get: (id) => unwrap(client.get(`/decisions/${id}`)),
    create: (body) => unwrap(client.post("/decisions", body)).finally(() => clearCached("boards")),
    remove: (id) => unwrap(client.delete(`/decisions/${id}`)).finally(() => clearCached("boards")),
    setStatus: (id, status) => unwrap(client.patch(`/decisions/${id}/status`, { status })).finally(() => clearCached("boards")),
    addOption: (id, name) => unwrap(client.post(`/decisions/${id}/options`, { name })),
    addOptionFull: (id, body) => unwrap(client.post(`/decisions/${id}/options`, body)),
    updateOption: (id, optionId, body) => unwrap(client.put(`/decisions/${id}/options/${optionId}`, body)),
    removeOption: (id, optionId) => unwrap(client.delete(`/decisions/${id}/options/${optionId}`)),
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
    /** Every poll the user can see, each with its decision title (one request). */
    all: () => unwrap(client.get("/polls")),
    forDecision: (decisionId) => unwrap(client.get(`/decisions/${decisionId}/polls`)),
    create: (decisionId, body) => unwrap(client.post(`/decisions/${decisionId}/polls`, body)),
    vote: (pollId, body) => unwrap(client.post(`/polls/${pollId}/votes`, body)),
    results: (pollId) => unwrap(client.get(`/polls/${pollId}/results`)),
    close: (pollId) => unwrap(client.post(`/polls/${pollId}/close`)),
    delete: (pollId) => unwrap(client.delete(`/polls/${pollId}`)),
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
    remove: (id) => unwrap(client.delete(`/communities/${id}`)).finally(() => clearCached("communities")),
    invite: (id, email) => unwrap(client.post(`/communities/${id}/invitations`, { email })),
};

/* ---------- invitations ---------- */
export const invitationApi = {
    forDecision: (decisionId) => unwrap(client.get(`/decisions/${decisionId}/invitations`)),
    inviteToDecision: (decisionId, email) => unwrap(client.post(`/decisions/${decisionId}/invitations`, { email })),
    cancel: (decisionId, invitationId) => unwrap(client.delete(`/decisions/${decisionId}/invitations/${invitationId}`)),
    mine: () => unwrap(client.get("/invitations/me")),
    // kind is "decisions" or "communities"
    accept: (kind, id) => unwrap(client.post(`/invitations/${kind}/${id}/accept`)),
    decline: (kind, id) => unwrap(client.post(`/invitations/${kind}/${id}/decline`)),
};

/* ---------- account ---------- */
export const accountApi = {
    votingHistory: () => unwrap(client.get("/users/me/voting-history")),
    deactivate: (confirmation, password) => unwrap(client.post("/users/me/deactivate", { confirmation, password })),
};

/* ---------- server-made reports (CSV, Excel, PDF) ---------- */
export const reportApi = {
    /** type: decisions | polls | communities | voting   format: csv | xlsx | pdf. Saves the file in the browser. */
    download: async (type, format) => {
        let response;
        try {
            response = await client.get(`/reports/${type}/${format}`, { responseType: "blob" });
        } catch (error) {
            // an error body also arrives as a blob: read it so the real message can be shown
            if (error.response && error.response.data instanceof Blob) {
                try {
                    error.response.data = JSON.parse(await error.response.data.text());
                } catch {
                    /* not JSON: keep the default message */
                }
            }
            throw error;
        }
        const url = URL.createObjectURL(response.data);
        const link = document.createElement("a");
        link.href = url;
        link.download = `${type}-report.${format}`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
    },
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
