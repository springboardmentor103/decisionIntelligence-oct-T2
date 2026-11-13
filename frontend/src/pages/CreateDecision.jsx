
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

export default function CreateDecision() {
    const navigate = useNavigate();

    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [category, setCategory] = useState("Career");
    const [options, setOptions] = useState(["", ""]);
    const [visibility, setVisibility] = useState("Private");
    const [message, setMessage] = useState("");

    const addOption = () => {
        setOptions([...options, ""]);
    };

    const updateOption = (index, value) => {
        const updatedOptions = [...options];
        updatedOptions[index] = value;
        setOptions(updatedOptions);
    };

    const removeOption = (index) => {
        if (options.length <= 2) return;
        setOptions(options.filter((_, i) => i !== index));
    };

    const handleSubmit = (e) => {
        e.preventDefault();

        const validOptions = options.filter((option) => option.trim() !== "");

        if (!title.trim() || validOptions.length < 2) {
            setMessage("Please enter a title and at least two options.");
            return;
        }

        setMessage(
            "Your decision board form is ready! Backend saving will be connected later."
        );
    };

    return (
        <div className="min-h-screen bg-[#f7f6fc] text-[#111126]">

            {/* Header */}
            <header className="border-b border-[#ebe8f4] bg-white px-6 py-5">
                <div className="mx-auto flex max-w-6xl items-center justify-between">
                    <Link to="/dashboard" className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#6957e8] text-xl font-bold text-white">
              ✓
            </span>
                        <span className="text-xl font-bold">DecisionHub</span>
                    </Link>

                    <Link
                        to="/dashboard"
                        className="text-sm font-semibold text-[#77748d] hover:text-[#6957e8]"
                    >
                        ← Back to Dashboard
                    </Link>
                </div>
            </header>

            {/* Main Form */}
            <main className="mx-auto max-w-4xl px-5 py-10 md:py-14">

                <div className="mb-9">
                    <p className="text-sm font-bold tracking-widest text-[#6957e8]">
                        CREATE NEW BOARD
                    </p>

                    <h1 className="mt-3 text-3xl font-bold md:text-4xl">
                        Create a Decision Board
                    </h1>

                    <p className="mt-3 text-[#85849c]">
                        Bring your options together and invite others to help you decide.
                    </p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-7">

                    {/* Basic Information */}
                    <section className="rounded-2xl border border-[#ebe8f4] bg-white p-6 md:p-8">
                        <h2 className="text-xl font-bold">Basic Information</h2>

                        <div className="mt-6 space-y-5">
                            <div>
                                <label className="mb-2 block text-sm font-semibold">
                                    Decision Title *
                                </label>

                                <input
                                    type="text"
                                    value={title}
                                    onChange={(e) => setTitle(e.target.value)}
                                    placeholder="e.g. Which career path should I choose?"
                                    className="w-full rounded-xl border border-[#e5e1f0] px-4 py-3 outline-none focus:border-[#6957e8] focus:ring-2 focus:ring-purple-100"
                                    required
                                />
                            </div>

                            <div>
                                <label className="mb-2 block text-sm font-semibold">
                                    Description
                                </label>

                                <textarea
                                    value={description}
                                    onChange={(e) => setDescription(e.target.value)}
                                    placeholder="Explain your decision and what you need help with..."
                                    rows="4"
                                    className="w-full resize-none rounded-xl border border-[#e5e1f0] px-4 py-3 outline-none focus:border-[#6957e8] focus:ring-2 focus:ring-purple-100"
                                />
                            </div>

                            <div>
                                <label className="mb-2 block text-sm font-semibold">
                                    Category *
                                </label>

                                <select
                                    value={category}
                                    onChange={(e) => setCategory(e.target.value)}
                                    className="w-full rounded-xl border border-[#e5e1f0] bg-white px-4 py-3 outline-none focus:border-[#6957e8]"
                                >
                                    <option>Career</option>
                                    <option>Education</option>
                                    <option>Technology</option>
                                    <option>Business</option>
                                    <option>Community</option>
                                    <option>Personal</option>
                                    <option>Other</option>
                                </select>
                            </div>
                        </div>
                    </section>

                    {/* Decision Options */}
                    <section className="rounded-2xl border border-[#ebe8f4] bg-white p-6 md:p-8">
                        <h2 className="text-xl font-bold">Decision Options</h2>

                        <p className="mt-2 text-sm text-[#85849c]">
                            Add at least two options that people can compare and vote on.
                        </p>

                        <div className="mt-6 space-y-4">
                            {options.map((option, index) => (
                                <div key={index} className="flex items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#eeeaff] font-bold text-[#6957e8]">
                    {index + 1}
                  </span>

                                    <input
                                        type="text"
                                        value={option}
                                        onChange={(e) => updateOption(index, e.target.value)}
                                        placeholder={`Enter option ${index + 1}`}
                                        className="min-w-0 flex-1 rounded-xl border border-[#e5e1f0] px-4 py-3 outline-none focus:border-[#6957e8]"
                                        required
                                    />

                                    {options.length > 2 && (
                                        <button
                                            type="button"
                                            onClick={() => removeOption(index)}
                                            className="rounded-lg px-3 py-2 text-red-500 hover:bg-red-50"
                                            aria-label={`Remove option ${index + 1}`}
                                        >
                                            ✕
                                        </button>
                                    )}
                                </div>
                            ))}
                        </div>

                        <button
                            type="button"
                            onClick={addOption}
                            className="mt-5 rounded-xl border border-[#6957e8] px-5 py-3 font-semibold text-[#6957e8] hover:bg-[#f5f3fc]"
                        >
                            + Add Another Option
                        </button>
                    </section>

                    {/* Collaboration Settings */}
                    <section className="rounded-2xl border border-[#ebe8f4] bg-white p-6 md:p-8">
                        <h2 className="text-xl font-bold">Collaboration Settings</h2>

                        <div className="mt-6">
                            <label className="mb-2 block text-sm font-semibold">
                                Who can access this decision?
                            </label>

                            <select
                                value={visibility}
                                onChange={(e) => setVisibility(e.target.value)}
                                className="w-full rounded-xl border border-[#e5e1f0] bg-white px-4 py-3 outline-none focus:border-[#6957e8]"
                            >
                                <option>Private</option>
                                <option>Invite Only</option>
                                <option>Public Community</option>
                            </select>

                            <p className="mt-2 text-xs text-[#9995aa]">
                                You can configure access and invite members when backend
                                integration is added.
                            </p>
                        </div>
                    </section>

                    {/* Submit */}
                    <div>
                        {message && (
                            <p className="mb-4 rounded-xl bg-purple-50 p-4 text-sm text-[#6957e8]">
                                {message}
                            </p>
                        )}

                        <div className="flex flex-col-reverse justify-end gap-3 sm:flex-row">
                            <Link
                                to="/dashboard"
                                className="rounded-xl border border-[#e5e1f0] bg-white px-7 py-4 text-center font-semibold text-[#77748d] hover:bg-gray-50"
                            >
                                Cancel
                            </Link>

                            <button
                                type="submit"
                                className="rounded-xl bg-[#6957e8] px-8 py-4 font-semibold text-white shadow-lg shadow-purple-200 hover:bg-[#5846d4]"
                            >
                                Create Decision Board →
                            </button>
                        </div>
                    </div>
                </form>
            </main>
        </div>
    );
}
