
import { useState } from "react";
import WorkspaceLayout from "../components/WorkspaceLayout";

const initialItems = [
    ["Voting reminder", "Goa vs Bali closes in 5 days. You have not voted yet.", "10 min ago"],
    ["New comment", "Meera replied to your comment on Startup vs Corporate Job.", "Yesterday"],
    ["Community invitation", "You were invited to join the Technology community.", "Yesterday"],
    ["Poll completed", "iPhone vs Samsung has ended. See the final results.", "Yesterday"],
    ["System", "Your weekly decision report is ready to download.", "Yesterday"],
];

export default function Notifications() {
    const [items, setItems] = useState(initialItems);
    const [channels, setChannels] = useState(["In-app", "Email", "Push", "Voting reminders", "New comments"]);

    const toggleChannel = (name) => {
        setChannels((old) => old.includes(name) ? old.filter((x) => x !== name) : [...old, name]);
    };

    return (
        <WorkspaceLayout>
            <header className="flex flex-wrap justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-semibold">Notifications</h1>
                    <p className="mt-3 text-[#85849c]">Reminders, replies and updates across your boards and communities.</p>
                </div>
                <button onClick={() => setItems([])} className="rounded-xl border bg-white px-5 py-3 font-semibold">
                    Mark all as read
                </button>
            </header>

            <div className="mt-8 grid gap-6 xl:grid-cols-[1.6fr_0.8fr]">
                <section className="rounded-3xl border bg-white p-7">
                    {items.length === 0 ? <p className="text-[#85849c]">No unread notifications.</p> : items.map(([title, description, time]) => (
                        <article key={title} className="flex gap-4 border-b py-7 last:border-0">
                            <span className="mt-1 h-3 w-3 shrink-0 rounded-full bg-[#6957e8]" />
                            <div className="flex-1">
                                <h2 className="font-semibold">{title}</h2>
                                <p className="mt-2 text-sm text-[#85849c]">{description}</p>
                                <p className="mt-3 text-xs text-[#6957e8]">View →</p>
                            </div>
                            <span className="text-xs text-[#aaa5bd]">{time}</span>
                        </article>
                    ))}
                </section>

                <section className="rounded-3xl border bg-white p-7">
                    <h2 className="text-xl font-semibold">Delivery channels</h2>
                    {["In-app", "Email", "Push", "Voting reminders", "New comments", "Poll completion alerts"].map((name) => (
                        <label key={name} className="flex justify-between border-b py-5 text-sm">
                            {name}
                            <input type="checkbox" checked={channels.includes(name)} onChange={() => toggleChannel(name)} className="accent-[#6957e8]" />
                        </label>
                    ))}
                </section>
            </div>
        </WorkspaceLayout>
    );
}
