
import { useState } from "react";
import WorkspaceLayout from "../components/WorkspaceLayout";

export default function Profile() {
    const [name, setName] = useState("Himanshi Sharma");
    const [email, setEmail] = useState("himanshi@example.com");

    return (
        <WorkspaceLayout>
            <div className="rounded-3xl border bg-white p-8">
                <div className="flex items-center gap-6">
                    <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#e8e2ff] text-2xl font-bold text-[#6957e8]">
                        {name.split(" ").map((x) => x[0]).join("").slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                        <h1 className="text-2xl font-semibold">{name}</h1>
                        <p className="mt-2 text-sm text-[#85849c]">Role: User · Career, Technology, Travel</p>
                    </div>
                </div>
            </div>

            <div className="mt-6 grid gap-6 xl:grid-cols-2">
                <section className="rounded-3xl border bg-white p-7">
                    <h2 className="text-xl font-semibold">My decision history</h2>
                    {["Startup vs Corporate Job", "Goa vs Bali", "Remote vs Office Work"].map((item) => (
                        <div key={item} className="border-b py-6">
                            <p className="font-semibold">{item}</p>
                            <p className="mt-2 text-sm text-[#85849c]">Decision history and voting activity</p>
                        </div>
                    ))}
                </section>

                <section className="rounded-3xl border bg-white p-7">
                    <h2 className="text-xl font-semibold">Voting history</h2>
                    {["Goa vs Bali", "Remote vs Office Work"].map((item) => (
                        <div key={item} className="border-b py-6">
                            <p className="font-semibold">{item}</p>
                            <p className="mt-2 text-sm text-[#85849c]">Your previous vote</p>
                        </div>
                    ))}
                </section>
            </div>

            <section className="mt-6 max-w-3xl rounded-3xl border bg-white p-7">
                <h2 className="text-xl font-semibold">Account settings</h2>
                <form onSubmit={(e) => { e.preventDefault(); alert("Profile updated locally."); }} className="mt-6 space-y-5">
                    <div>
                        <label className="mb-2 block text-sm font-semibold">Display name</label>
                        <input value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-xl border p-4" />
                    </div>
                    <div>
                        <label className="mb-2 block text-sm font-semibold">Email</label>
                        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-xl border p-4" />
                    </div>
                    <button className="rounded-xl bg-[#6957e8] px-6 py-3 font-semibold text-white">Save changes</button>
                </form>
            </section>
        </WorkspaceLayout>
    );
}
