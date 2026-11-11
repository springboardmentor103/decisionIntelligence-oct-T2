
import { useState } from "react";
import { Link } from "react-router-dom";
import WorkspaceLayout from "../components/WorkspaceLayout";

const initialPolls = [
    {
        id: 1,
        question: "Which frontend technology should we use?",
        options: ["React", "Angular", "Vue"],
        votes: 42,
        status: "Active",
    },
    {
        id: 2,
        question: "Where should we plan our team outing?",
        options: ["Goa", "Manali", "Mumbai"],
        votes: 28,
        status: "Active",
    },
    {
        id: 3,
        question: "Which project management tool is best?",
        options: ["Trello", "Jira", "Notion"],
        votes: 36,
        status: "Closed",
    },
];

export default function Polls() {
    const [polls, setPolls] = useState(initialPolls);
    const [showForm, setShowForm] = useState(false);

    const [question, setQuestion] = useState("");
    const [options, setOptions] = useState(["", ""]);
    const [pollType, setPollType] = useState("Single choice");
    const [closingDate, setClosingDate] = useState("");
    const [allowComments, setAllowComments] = useState(true);
    const [message, setMessage] = useState("");

    const addOption = () => {
        setOptions([...options, ""]);
    };

    const updateOption = (index, value) => {
        const updated = [...options];
        updated[index] = value;
        setOptions(updated);
    };

    const removeOption = (index) => {
        if (options.length <= 2) return;
        setOptions(options.filter((_, i) => i !== index));
    };

    const createPoll = (e) => {
        e.preventDefault();

        const validOptions = options
            .map((option) => option.trim())
            .filter(Boolean);

        if (validOptions.length < 2) {
            setMessage("Please enter at least two poll options.");
            return;
        }

        const newPoll = {
            id: Date.now(),
            question: question.trim(),
            options: validOptions,
            votes: 0,
            status: "Active",
            type: pollType,
            closingDate,
            allowComments,
        };

        setPolls([newPoll, ...polls]);
        setQuestion("");
        setOptions(["", ""]);
        setPollType("Single choice");
        setClosingDate("");
        setAllowComments(true);
        setMessage("Poll created successfully!");
        setShowForm(false);
    };

    return (
        <WorkspaceLayout>
            <div className="mx-auto max-w-7xl">

                {/* Header */}
                <header className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
                    <div>
                        <p className="text-sm text-[#8d89a5]">
                            WORKSPACE / POLLS
                        </p>
                        <h1 className="mt-2 text-4xl font-semibold">
                            Polls
                        </h1>
                        <p className="mt-3 text-[#85849c]">
                            Create polls, collect votes and understand community opinions.
                        </p>
                    </div>

                    <button
                        onClick={() => {
                            setShowForm(!showForm);
                            setMessage("");
                        }}
                        className="rounded-xl bg-[#6957e8] px-6 py-4 font-semibold text-white hover:bg-[#5846d4]"
                    >
                        + Create Poll
                    </button>
                </header>

                {/* Statistics */}
                <section className="mt-8 grid gap-5 sm:grid-cols-3">
                    {[
                        { title: "Total Polls", value: polls.length },
                        {
                            title: "Active Polls",
                            value: polls.filter((p) => p.status === "Active").length,
                        },
                        {
                            title: "Total Votes",
                            value: polls.reduce((sum, p) => sum + p.votes, 0),
                        },
                    ].map((stat) => (
                        <div
                            key={stat.title}
                            className="rounded-2xl border border-[#e8e4f2] bg-white p-6"
                        >
                            <p className="text-sm text-[#85849c]">{stat.title}</p>
                            <h2 className="mt-3 text-3xl font-bold">{stat.value}</h2>
                        </div>
                    ))}
                </section>

                {/* Create Poll Form */}
                {showForm && (
                    <section className="mt-8 rounded-2xl border border-[#e8e4f2] bg-white p-6 md:p-8">
                        <div className="flex items-center justify-between">
                            <h2 className="text-2xl font-bold">Create a new poll</h2>
                            <button
                                onClick={() => setShowForm(false)}
                                className="text-xl text-[#85849c]"
                                aria-label="Close poll form"
                            >
                                ✕
                            </button>
                        </div>

                        <form onSubmit={createPoll} className="mt-7 space-y-6">

                            {/* Question */}
                            <div>
                                <label className="mb-2 block font-semibold">
                                    Poll question
                                </label>
                                <input
                                    type="text"
                                    value={question}
                                    onChange={(e) => setQuestion(e.target.value)}
                                    placeholder="e.g. Which technology should we use?"
                                    required
                                    className="w-full rounded-xl border border-[#ddd8eb] px-4 py-4 outline-none focus:border-[#6957e8]"
                                />
                            </div>

                            {/* Options */}
                            <div>
                                <label className="mb-3 block font-semibold">
                                    Poll options
                                </label>

                                <div className="space-y-3">
                                    {options.map((option, index) => (
                                        <div key={index} className="flex gap-3">
                                            <input
                                                type="text"
                                                value={option}
                                                onChange={(e) =>
                                                    updateOption(index, e.target.value)
                                                }
                                                placeholder={`Option ${index + 1}`}
                                                required
                                                className="min-w-0 flex-1 rounded-xl border border-[#ddd8eb] px-4 py-3 outline-none focus:border-[#6957e8]"
                                            />

                                            {options.length > 2 && (
                                                <button
                                                    type="button"
                                                    onClick={() => removeOption(index)}
                                                    className="rounded-xl border border-red-200 px-4 text-red-500"
                                                >
                                                    Remove
                                                </button>
                                            )}
                                        </div>
                                    ))}
                                </div>

                                <button
                                    type="button"
                                    onClick={addOption}
                                    className="mt-4 rounded-xl border border-[#ddd8eb] px-5 py-3 font-semibold text-[#6957e8] hover:bg-[#f5f3fc]"
                                >
                                    + Add another option
                                </button>
                            </div>

                            {/* Poll Settings */}
                            <div className="grid gap-5 md:grid-cols-2">
                                <div>
                                    <label className="mb-2 block font-semibold">
                                        Poll type
                                    </label>
                                    <select
                                        value={pollType}
                                        onChange={(e) => setPollType(e.target.value)}
                                        className="w-full rounded-xl border border-[#ddd8eb] bg-white px-4 py-4"
                                    >
                                        <option>Single choice</option>
                                        <option>Multiple choice</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="mb-2 block font-semibold">
                                        Poll closing date
                                    </label>
                                    <input
                                        type="date"
                                        value={closingDate}
                                        min={new Date().toISOString().split("T")[0]}
                                        onChange={(e) => setClosingDate(e.target.value)}
                                        className="w-full rounded-xl border border-[#ddd8eb] bg-white px-4 py-4"
                                    />
                                </div>
                            </div>

                            {/* Comments */}
                            <label className="flex items-center gap-3 text-sm text-[#77748d]">
                                <input
                                    type="checkbox"
                                    checked={allowComments}
                                    onChange={(e) => setAllowComments(e.target.checked)}
                                    className="accent-[#6957e8]"
                                />
                                Allow participants to comment on this poll
                            </label>

                            {message && (
                                <p className="text-sm text-[#6957e8]">{message}</p>
                            )}

                            <div className="flex flex-wrap gap-3">
                                <button
                                    type="submit"
                                    className="rounded-xl bg-[#6957e8] px-7 py-3 font-semibold text-white hover:bg-[#5846d4]"
                                >
                                    Publish Poll
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setShowForm(false)}
                                    className="rounded-xl border border-[#ddd8eb] px-7 py-3 font-semibold"
                                >
                                    Cancel
                                </button>
                            </div>
                        </form>
                    </section>
                )}

                {/* Message */}
                {!showForm && message && (
                    <p className="mt-5 text-sm font-medium text-[#6957e8]">
                        {message}
                    </p>
                )}

                {/* Poll List */}
                <section className="mt-10">
                    <div className="mb-5 flex items-center justify-between">
                        <div>
                            <h2 className="text-2xl font-bold">All Polls</h2>
                            <p className="mt-1 text-sm text-[#85849c]">
                                Manage and monitor your polls.
                            </p>
                        </div>
                    </div>

                    <div className="grid gap-5 lg:grid-cols-2">
                        {polls.map((poll) => (
                            <div
                                key={poll.id}
                                className="rounded-2xl border border-[#e8e4f2] bg-white p-6"
                            >
                                <div className="flex items-start justify-between gap-3">
                                    <h3 className="text-lg font-bold">
                                        {poll.question}
                                    </h3>

                                    <span
                                        className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${
                                            poll.status === "Active"
                                                ? "bg-green-100 text-green-700"
                                                : "bg-gray-100 text-gray-600"
                                        }`}
                                    >
                                        {poll.status}
                                    </span>
                                </div>

                                <p className="mt-2 text-sm text-[#85849c]">
                                    {poll.votes} votes received
                                </p>

                                <div className="mt-5 space-y-3">
                                    {poll.options.map((option, index) => (
                                        <div
                                            key={index}
                                            className="rounded-xl bg-[#f7f5ff] px-4 py-3 text-sm"
                                        >
                                            {option}
                                        </div>
                                    ))}
                                </div>

                                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#eeeaf5] pt-4">
                                    <span className="text-xs text-[#85849c]">
                                        {poll.type || "Single choice"}
                                    </span>
                                    <Link
                                        to={`/polls/${poll.id}`}
                                        className="font-semibold text-[#6957e8] hover:underline"
                                    >
                                        View details →
                                    </Link>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>
            </div>
        </WorkspaceLayout>
    );
}
