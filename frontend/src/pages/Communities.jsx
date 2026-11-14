
import { useState } from "react";
import WorkspaceLayout from "../components/WorkspaceLayout";

const communities = [
    ["Career", "Career Switchers", "2.4k", "18"],
    ["Education", "Campus Decisions", "1.8k", "12"],
    ["Technology", "Dev Choices", "3.1k", "25"],
    ["Travel", "Trip Planners", "2.2k", "14"],
    ["Finance", "Money Matters", "1.5k", "9"],
    ["Lifestyle", "Everyday Life", "1.2k", "11"],
];

export default function Communities() {
    const [category, setCategory] = useState("All");
    const [joined, setJoined] = useState(["Career Switchers"]);

    const visible = category === "All"
        ? communities
        : communities.filter((item) => item[0] === category);

    return (
        <WorkspaceLayout>
            <header className="flex flex-wrap justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-semibold">Communities</h1>
                    <p className="mt-3 text-[#85849c]">Join groups by category and get advice from people who have been there.</p>
                </div>
                <button className="rounded-xl bg-[#6957e8] px-6 py-4 font-semibold text-white">Create community</button>
            </header>

            <div className="mt-8 flex flex-wrap gap-3">
                {["All", "Career", "Education", "Technology", "Travel", "Finance", "Lifestyle"].map((item) => (
                    <button key={item} onClick={() => setCategory(item)}
                            className={`rounded-full border px-5 py-3 ${category === item ? "bg-[#6957e8] text-white" : "bg-white"}`}>
                        {item}
                    </button>
                ))}
            </div>

            <div className="mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                {visible.map(([type, name, members, boards]) => {
                    const isJoined = joined.includes(name);
                    return (
                        <div key={name} className="rounded-3xl border bg-white p-7">
                            <span className="rounded-lg bg-[#eeeaff] px-3 py-2 text-xs font-bold uppercase text-[#6957e8]">{type}</span>
                            <h2 className="mt-7 text-xl font-semibold">{name}</h2>
                            <p className="mt-3 text-sm text-[#85849c]">{members} members · {boards} active boards</p>
                            <button onClick={() => setJoined((old) => isJoined ? old.filter((x) => x !== name) : [...old, name])}
                                    className={`mt-6 rounded-xl px-5 py-3 font-semibold ${isJoined ? "border bg-white" : "bg-[#6957e8] text-white"}`}>
                                {isJoined ? "Joined" : "Join community"}
                            </button>
                        </div>
                    );
                })}
            </div>
        </WorkspaceLayout>
    );
}
