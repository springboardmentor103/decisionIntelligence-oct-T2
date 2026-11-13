
import { Link, useLocation } from "react-router-dom";

const navigation = [
    { name: "Overview", path: "/dashboard" },
    { name: "Decision Boards", path: "/decisions" },
    { name: "New Board", path: "/create-decision" },
    { name: "Communities", path: "/communities" },
    { name: "Notifications", path: "/notifications" },
    { name: "Reports", path: "/reports" },
    { name: "Profile", path: "/profile" },
    { name: "Polls", path: "/polls" },
];

export default function WorkspaceLayout({ children }) {
    const location = useLocation();

    return (
        <div className="min-h-screen bg-[#f5f3fc] text-[#111126] md:flex">

            {/* Sidebar */}
            <aside className="flex w-full flex-col bg-[#111025] px-5 py-6 text-white md:fixed md:inset-y-0 md:left-0 md:w-[280px]">

                {/* Logo */}
                <Link
                    to="/"
                    className="mb-12 flex items-center gap-3 text-2xl font-bold"
                >
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#6957e8]">
                        ✓
                    </span>
                    DecisionHub
                </Link>

                {/* Navigation */}
                <nav className="flex-1 space-y-3">
                    {navigation.map((item) => (
                        <Link
                            key={item.path}
                            to={item.path}
                            className={`block rounded-xl px-4 py-4 font-semibold transition ${
                                location.pathname === item.path
                                    ? "bg-[#6957e8] text-white"
                                    : "text-white/75 hover:bg-white/10"
                            }`}
                        >
                            {item.name}
                        </Link>
                    ))}
                </nav>

                {/* Logout */}
                <Link
                    to="/"
                    className="mt-8 py-3 text-center text-white/60 hover:text-white"
                >
                    Log out
                </Link>
            </aside>

            {/* Page Content */}
            <main className="min-w-0 flex-1 px-5 py-8 md:ml-[280px] md:px-10">
                {children}
            </main>

        </div>
    );
}
