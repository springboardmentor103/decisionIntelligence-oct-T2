import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { accountRoles, analyticsApi, authApi, decisionApi, invitationApi, notificationApi } from "../api";
import { session } from "../api/client";
import { prefetch } from "../api/pageCache";
import { prefetchCommunities, prefetchPolls } from "../api/pageData";

const navigation = [
    { name: "Overview", path: "/dashboard" },
    { name: "Decision Boards", path: "/decisions" },
    { name: "New Board", path: "/create-decision" },
    { name: "Polls", path: "/polls" },
    { name: "Communities", path: "/communities" },
    { name: "Invitations", path: "/invitations" },
    { name: "Analytics", path: "/analytics" },
    { name: "Reports", path: "/reports" },
    { name: "Feedback", path: "/feedback" },
    { name: "Profile", path: "/profile" },
];

// Only site moderators and admins get the Moderation menu item.
const moderationItem = { name: "Moderation", path: "/moderation" };

export default function WorkspaceLayout({ children }) {
    const location = useLocation();
    const navigate = useNavigate();
    const [unread, setUnread] = useState(0);
    const roles = accountRoles(session.user());
    const menu = roles.includes("ADMIN") || roles.includes("MODERATOR")
        ? [...navigation.slice(0, -1), moderationItem, navigation[navigation.length - 1]]
        : navigation;

    // Show the number of unread notifications next to the menu item.
    useEffect(() => {
        let active = true;
        const refresh = () => {
            notificationApi.unreadCount().then((n) => active && setUnread(n)).catch(() => {});
        };
        refresh();
        const timer = setInterval(refresh, 60000);
        window.addEventListener("dh:notifications-changed", refresh);
        return () => {
            active = false;
            clearInterval(timer);
            window.removeEventListener("dh:notifications-changed", refresh);
        };
    }, []);

    // Start loading a page's data when the mouse is over (or a finger touches) its menu item.
    const PREFETCH = {
        "/analytics": () => prefetch("me", analyticsApi.me),
        "/decisions": () => prefetch("boards", () => decisionApi.list()),
        "/polls": prefetchPolls,
        "/communities": prefetchCommunities,
        "/invitations": () => prefetch("invitations", invitationApi.mine),
        "/profile": () => {
            prefetch("profile", authApi.me);
            prefetch("me", analyticsApi.me);
            prefetch("mine", () => decisionApi.list({ scope: "mine" }));
            prefetch("saved", decisionApi.saved);
        },
    };
    const hover = (item) => {
        const run = PREFETCH[item.path];
        return run ? { onMouseEnter: run, onFocus: run, onTouchStart: run } : {};
    };

    // A menu item stays highlighted on its sub-pages too: /decisions/123 highlights "Decision Boards",
    // /communities/123 highlights "Communities". Pages that belong to a section but are not in the menu
    // (like Compare Options) are listed in `belongsTo`.
    const belongsTo = { "/compare-options": "/decisions" };
    const underPath = (base) => location.pathname === base || location.pathname.startsWith(`${base}/`);
    const isActive = (item) =>
        underPath(item.path) || Object.entries(belongsTo).some(([page, section]) => section === item.path && underPath(page));
    const onNotifications = underPath("/notifications");

    const handleLogout = async () => {
        await authApi.logout();
        navigate("/login");
    };

    const logo = (
        <Link to="/" className="flex items-center gap-3 text-xl font-bold text-white">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#6957e8]">✓</span>
            DecisionHub
        </Link>
    );

    // Notification bell shown beside the DecisionHub name.
    const bell = (
        <Link to="/notifications" title="Notifications"
              aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
              className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white hover:bg-white/10 ${onNotifications ? "bg-[#6957e8]" : ""}`}>
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2"
                 strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
                <path d="M13.7 21a2 2 0 0 1-3.4 0" />
            </svg>
            {unread > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#ff6b6b] px-1 text-[10px] font-bold">
                    {unread > 99 ? "99+" : unread}
                </span>
            )}
        </Link>
    );

    return (
        <div className="min-h-screen bg-[#f5f3fc] text-[#111126]">

            {/* Phone / small screens: slim top bar with a scrolling menu */}
            <header className="bg-[#111025] px-4 py-3 text-white md:hidden print:hidden">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">{logo}{bell}</div>
                    <button type="button" onClick={handleLogout}
                            className="rounded-lg border border-white/30 px-3 py-1.5 text-sm font-semibold hover:bg-white/10">
                        Log out
                    </button>
                </div>
                <nav className="no-scrollbar mt-3 flex gap-2 overflow-x-auto pb-1">
                    {menu.map((item) => (
                        <Link key={item.path} to={item.path}
                              {...hover(item)}
                              className={`shrink-0 rounded-lg px-3 py-2 text-sm font-semibold ${
                                  isActive(item) ? "bg-[#6957e8] text-white" : "bg-white/10 text-white/80"
                              }`}>
                            {item.name}
                        </Link>
                    ))}
                </nav>
            </header>

            {/* Desktop: fixed sidebar that always shows every item and the Log out button */}
            <aside className="fixed inset-y-0 left-0 hidden w-[260px] flex-col bg-[#111025] px-4 py-4 text-white md:flex print:!hidden">
                <div className="mb-3 flex items-center justify-between px-1">{logo}{bell}</div>

                {/* Menu items, then Log out right after Polls/Profile so it is always visible */}
                <nav className="no-scrollbar flex min-h-0 max-h-[680px] flex-1 flex-col justify-evenly gap-1 overflow-y-auto">
                    {menu.map((item) => (
                        <Link key={item.path} to={item.path}
                              {...hover(item)}
                              className={`flex items-center justify-between rounded-xl px-4 py-2.5 font-semibold transition ${
                                  isActive(item) ? "bg-[#6957e8] text-white" : "text-white/75 hover:bg-white/10"
                              }`}>
                            {item.name}
                        </Link>
                    ))}
                </nav>

                {/* Always visible, never scrolls away */}
                <button type="button" onClick={handleLogout}
                        className="mt-auto w-full shrink-0 rounded-xl border border-white/25 py-2 font-semibold text-white hover:bg-white/10">
                    Log out
                </button>
            </aside>

            {/* Page content */}
            <main className="min-w-0 px-5 py-8 md:ml-[260px] md:px-10 print:!ml-0">{children}</main>
        </div>
    );
}