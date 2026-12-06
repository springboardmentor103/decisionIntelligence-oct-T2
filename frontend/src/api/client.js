import axios from "axios";

// Backend address. Change it in the .env file (VITE_API_URL), not here.
export const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8080/api";

/* ---------- token storage (localStorage, wrapped so it never crashes) ---------- */
const KEYS = { access: "dh_access", refresh: "dh_refresh", user: "dh_user" };

function read(key) {
    try {
        return localStorage.getItem(key);
    } catch {
        return null;
    }
}

function write(key, value) {
    try {
        if (value === null || value === undefined) localStorage.removeItem(key);
        else localStorage.setItem(key, value);
    } catch {
        /* storage blocked: ignore */
    }
}

export const session = {
    accessToken: () => read(KEYS.access),
    refreshToken: () => read(KEYS.refresh),
    user: () => {
        try {
            return JSON.parse(read(KEYS.user) || "null");
        } catch {
            return null;
        }
    },
    isLoggedIn: () => Boolean(read(KEYS.access)),
    save: ({ accessToken, refreshToken, user }) => {
        write(KEYS.access, accessToken);
        write(KEYS.refresh, refreshToken);
        if (user) write(KEYS.user, JSON.stringify(user));
    },
    clear: () => {
        write(KEYS.access, null);
        write(KEYS.refresh, null);
        write(KEYS.user, null);
    },
};

/* The email used for the last successful login, so the login form can show it. Only the email is kept, never the password. */
const LAST_EMAIL = "dh_last_email";
export const lastEmail = () => read(LAST_EMAIL) || "";
export const rememberEmail = (email) => {
    if (email) write(LAST_EMAIL, email);
};

/* ---------- axios instance ---------- */
const client = axios.create({
    baseURL: API_URL,
    headers: { "Content-Type": "application/json" },
});

// Send the access token with every request.
client.interceptors.request.use((config) => {
    const token = session.accessToken();
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
});

// If the access token expired (15 minutes), get a new one with the refresh token and retry once.
let refreshing = null;

client.interceptors.response.use(
    (response) => response,
    async (error) => {
        const original = error.config;
        const isAuthCall = original?.url?.startsWith("/auth/");

        if (error.response?.status === 401 && !original._retried && !isAuthCall && session.refreshToken()) {
            original._retried = true;
            try {
                refreshing =
                    refreshing ||
                    axios.post(`${API_URL}/auth/refresh`, { refreshToken: session.refreshToken() });
                const res = await refreshing;
                refreshing = null;
                const data = res.data.data;
                session.save({ accessToken: data.accessToken, refreshToken: data.refreshToken, user: data.user });
                original.headers.Authorization = `Bearer ${data.accessToken}`;
                return client(original);
            } catch {
                refreshing = null;
            }
        }

        if (error.response?.status === 401 && !isAuthCall) {
            session.clear();
            window.location.href = "/login";
        }
        return Promise.reject(error);
    }
);

/** Turns any error into a short message that can be shown on screen. */
export function errorMessage(error) {
    if (!error.response) return "Cannot reach the server. Is the backend running on " + API_URL + " ?";
    const body = error.response.data;
    if (body && body.data && typeof body.data === "object" && !Array.isArray(body.data)) {
        const details = Object.values(body.data).join(" ");
        if (details) return details;
    }
    if (body && body.message) return body.message;
    if (error.response.status === 403) return "You are not allowed to do that.";
    return "Something went wrong (" + error.response.status + ").";
}

export default client;
