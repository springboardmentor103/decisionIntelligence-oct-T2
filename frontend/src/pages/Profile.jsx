
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import WorkspaceLayout from "../components/WorkspaceLayout";
import { authApi, decisionApi } from "../api";
import { errorMessage } from "../api/client";

export default function Profile() {
    const navigate = useNavigate();
    const logout = async () => {
        await authApi.logout();
        navigate("/login");
    };
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [roles, setRoles] = useState([]);
    const [history, setHistory] = useState([]);
    const [message, setMessage] = useState("");

    useEffect(() => {
        authApi.me().then((u) => {
            setName(u.fullName);
            setEmail(u.email);
            setRoles(u.roles || []);
        }).catch((e) => setMessage(errorMessage(e)));
        decisionApi.list({ scope: "mine" }).then(setHistory).catch(() => {});
    }, []);

    const save = async (e) => {
        e.preventDefault();
        try {
            const u = await authApi.updateMe({ fullName: name });
            setName(u.fullName);
            setMessage("Profile updated.");
        } catch (err) {
            setMessage(errorMessage(err));
        }
    };

    return (
        <WorkspaceLayout>
            <div className="rounded-3xl border bg-white p-8">
                <div className="flex items-center gap-6">
                    <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#e8e2ff] text-2xl font-bold text-[#6957e8]">
                        {name.split(" ").filter(Boolean).map((x) => x[0]).join("").slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                        <h1 className="text-2xl font-semibold">{name}</h1>
                        <p className="mt-2 text-sm text-[#85849c]">Role: {roles.join(", ") || "User"}</p>
                    </div>
                    <button type="button" onClick={logout}
                            className="ml-auto rounded-xl border border-red-200 px-6 py-3 font-semibold text-red-500 hover:bg-red-50">
                        Log out
                    </button>
                </div>
            </div>

            <div className="mt-6 grid gap-6 xl:grid-cols-2">
                <section className="rounded-3xl border bg-white p-7">
                    <h2 className="text-xl font-semibold">My decision history</h2>
                    {history.length === 0 && <p className="mt-5 text-[#85849c]">No decisions yet.</p>}
                    {history.map((item) => (
                        <div key={item.id} className="border-b py-6">
                            <p className="font-semibold">{item.title}</p>
                            <p className="mt-2 text-sm text-[#85849c]">Status: {item.status.toLowerCase()} · {item.optionCount} options</p>
                        </div>
                    ))}
                </section>

            </div>

            <section className="mt-6 max-w-3xl rounded-3xl border bg-white p-7">
                <h2 className="text-xl font-semibold">Account settings</h2>
                <form onSubmit={save} className="mt-6 space-y-5">
                    <div>
                        <label className="mb-2 block text-sm font-semibold">Display name</label>
                        <input value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-xl border p-4" />
                    </div>
                    <div>
                        <label className="mb-2 block text-sm font-semibold">Email</label>
                        <input type="email" value={email} readOnly className="w-full rounded-xl border bg-gray-50 p-4 text-[#85849c]" />
                    </div>
                    <button className="rounded-xl bg-[#6957e8] px-6 py-3 font-semibold text-white">Save changes</button>
                    {message && <p className="text-sm text-[#6957e8]">{message}</p>}
                </form>
            </section>
        </WorkspaceLayout>
    );
}
