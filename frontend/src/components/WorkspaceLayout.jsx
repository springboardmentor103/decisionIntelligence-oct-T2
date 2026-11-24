import { Link, useLocation, useNavigate } from "react-router-dom";
import { authApi } from "../api";

const navigation = [
    { name: "Overview", path: "/dashboard" },
    { name: "Decision Boards", path: "/decisions" },
    { name: "New Board", path: "/create-decision" },
    { name: "Polls", path: "/polls" },
    { name: "Communities", path: "/communities" },
    { name: "Notifications", path: "/notifications" },
    { name: "Reports", path: "/reports" },
    { name: "Profile", path: "/profile" },
];

export default function WorkspaceLayout({ children }) {
    const location = useLocation();
    const navigate = useNavigate();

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
                    {navigation.map((item) => (
                        <Link key={item.path} to={item.path}
                              className={`shrink-0 rounded-lg px-3 py-2 text-sm font-semibold ${
                                  location.pathname === item.path ? "bg-[#6957e8] text-white" : "bg-white/10 text-white/80"
                              }`}>
                            {item.name}
                        </Link>
                    ))}
                </nav>
            </header>

            {/* Desktop: fixed sidebar that always shows every item and the Log out button */}
            <aside className="fixed inset-y-0 left-0 hidden w-[260px] flex-col bg-[#111025] px-4 py-5 text-white md:flex print:!hidden">
                <div className="mb-5 px-1">{logo}</div>

                {/* Menu items, then Log out right after Polls/Profile so it is always visible */}
                <nav className="min-h-0 flex-1 space-y-2 overflow-y-auto">
                    {navigation.map((item) => (
                        <Link key={item.path} to={item.path}
                              className={`block rounded-xl px-4 py-3 font-semibold transition ${
                                  location.pathname === item.path ? "bg-[#6957e8] text-white" : "text-white/75 hover:bg-white/10"
                              }`}>
                            {item.name}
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
