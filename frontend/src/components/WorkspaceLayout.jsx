import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { accountRoles, authApi, notificationApi } from "../api";
import { session } from "../api/client";

const navigation = [
    { name: "Overview", path: "/dashboard" },
    { name: "Decision Boards", path: "/decisions" },
    { name: "New Board", path: "/create-decision" },
    { name: "Polls", path: "/polls" },
    { name: "Communities", path: "/communities" },
    { name: "Notifications", path: "/notifications" },
    { name: "Analytics", path: "/analytics" },
    { name: "Reports", path: "/reports" },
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

    const badge = (item) =>
        item.path === "/notifications" && unread > 0 ? (
            <span className="ml-2 inline-flex min-w-5 items-center justify-center rounded-full bg-[#ff6b6b] px-1.5 text-xs font-bold text-white">
                {unread > 99 ? "99+" : unread}
            </span>
        ) : null;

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

    return (
        <div className="min-h-screen bg-[#f5f3fc] text-[#111126]">

            {/* Phone / small screens: slim top bar with a scrolling menu */}
            <header className="bg-[#111025] px-4 py-3 text-white md:hidden print:hidden">
                <div className="flex items-center justify-between">
                    {logo}
                    <button type="button" onClick={handleLogout}
                            className="rounded-lg border border-white/30 px-3 py-1.5 text-sm font-semibold hover:bg-white/10">
                        Log out
                    </button>
                </div>
                <nav className="mt-3 flex gap-2 overflow-x-auto pb-1">
                    {menu.map((item) => (
                        <Link key={item.path} to={item.path}
                              className={`shrink-0 rounded-lg px-3 py-2 text-sm font-semibold ${
                                  location.pathname === item.path ? "bg-[#6957e8] text-white" : "bg-white/10 text-white/80"
                              }`}>
                            {item.name}{badge(item)}
                        </Link>
                    ))}
                </nav>
            </header>

            {/* Desktop: fixed sidebar that always shows every item and the Log out button */}
            <aside className="fixed inset-y-0 left-0 hidden w-[260px] flex-col bg-[#111025] px-4 py-5 text-white md:flex print:!hidden">
                <div className="mb-5 px-1">{logo}</div>

                {/* Menu items, then Log out right after Polls/Profile so it is always visible */}
                <nav className="min-h-0 flex-1 space-y-2 overflow-y-auto">
                    {menu.map((item) => (
                        <Link key={item.path} to={item.path}
                              className={`flex items-center justify-between rounded-xl px-4 py-3 font-semibold transition ${
                                  location.pathname === item.path ? "bg-[#6957e8] text-white" : "text-white/75 hover:bg-white/10"
                              }`}>
                            {item.name}{badge(item)}
                        </Link>
                    ))}

                    <button type="button" onClick={handleLogout}
                            className="mt-4 w-full rounded-xl border border-white/25 py-3 font-semibold text-white hover:bg-white/10">
                        Log out
                    </button>
                </nav>
            </aside>

            {/* Page content */}
            <main className="min-w-0 px-5 py-8 md:ml-[260px] md:px-10 print:!ml-0">{children}</main>
        </div>
    );
}
