import { useEffect, useState } from "react";
import { feedbackApi } from "../api";
import { errorMessage } from "../api/client";
import WorkspaceLayout from "../components/WorkspaceLayout";

export default function Feedback() {
    const [rating, setRating] = useState(0);
    const [category, setCategory] = useState("General");
    const [message, setMessage] = useState("");
    const [feedbackList, setFeedbackList] = useState([]);

    const CATEGORY_CODE = {
        "General": "GENERAL", "User Interface": "UI", "Decision Boards": "OTHER", "Voting & Polls": "OTHER",
        "Communities": "OTHER", "Analytics": "OTHER", "Suggestions": "FEATURE", "Bug Report": "BUG",
    };
    const [saving, setSaving] = useState(false);
    const toItem = (f) => ({ id: f.id, rating: f.rating, category: f.category, message: f.message,
        date: new Date(f.createdAt).toLocaleDateString() });

    // Earlier feedback of this user comes from the backend.
    useEffect(() => {
        feedbackApi.mine().then((rows) => setFeedbackList(rows.map(toItem))).catch(() => {});
    }, []);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!rating || !message.trim()) {
            alert("Please provide a rating and feedback.");
            return;
        }
        setSaving(true);
        try {
            const code = CATEGORY_CODE[category] || "GENERAL";
            const text = code === "OTHER" ? `[${category}] ${message.trim()}` : message.trim();
            const saved = await feedbackApi.send(rating, code, text);
            setFeedbackList((prev) => [toItem(saved), ...prev]);
            setRating(0);
            setCategory("General");
            setMessage("");
            alert("Thank you! Your feedback has been submitted.");
        } catch (error) {
            alert(errorMessage(error));
        } finally {
            setSaving(false);
        }
    };

    return (
        <WorkspaceLayout>
            <div className="mx-auto w-full max-w-6xl">

                {/* Header */}
                <div className="mb-4">
                    <h1 className="text-2xl font-bold text-[#111126]">
                        Feedback
                    </h1>
                    <p className="mt-1 text-sm text-gray-500">
                        Share your thoughts and help us improve DecisionHub.
                    </p>
                </div>

                {/* Feedback Form */}
                <div className="max-w-2xl rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">

                    <h2 className="text-lg font-semibold text-[#111126]">
                        Share Your Feedback
                    </h2>

                    <p className="mt-1 text-sm text-gray-500">
                        How was your experience with DecisionHub?
                    </p>

                    {/* Rating */}
                    <div className="mt-3">
                        <label className="text-sm font-medium text-gray-700">
                            Rate your experience
                        </label>

                        <div className="mt-3 flex gap-2">
                            {[1, 2, 3, 4, 5].map((star) => (
                                <button
                                    key={star}
                                    type="button"
                                    onClick={() => setRating(star)}
                                    aria-label={`Rate ${star} out of 5`}
                                    className={`text-2xl transition ${
                                        star <= rating
                                            ? "text-yellow-400"
                                            : "text-gray-300 hover:text-yellow-300"
                                    }`}
                                >
                                    ★
                                </button>
                            ))}
                        </div>

                        <p className="mt-1 text-xs text-gray-400">
                            {rating ? `${rating} out of 5 stars` : "Select a rating"}
                        </p>
                    </div>

                    {/* Category */}
                    <div className="mt-3">
                        <label className="text-sm font-medium text-gray-700">
                            Feedback category
                        </label>

                        <select
                            value={category}
                            onChange={(e) => setCategory(e.target.value)}
                            className="mt-2 w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#6957e8]"
                        >
                            <option>General</option>
                            <option>User Interface</option>
                            <option>Decision Boards</option>
                            <option>Voting & Polls</option>
                            <option>Communities</option>
                            <option>Analytics</option>
                            <option>Suggestions</option>
                            <option>Bug Report</option>
                        </select>
                    </div>

                    {/* Message */}
                    <div className="mt-3">
                        <label className="text-sm font-medium text-gray-700">
                            Your feedback
                        </label>

                        <textarea
                            rows={3}
                            value={message}
                            onChange={(e) => setMessage(e.target.value)}
                            placeholder="Tell us what you liked or what we can improve..."
                            className="mt-2 w-full resize-y rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#6957e8]"
                        />
                    </div>

                    {/* Submit */}
                    <button
                        onClick={handleSubmit}
                        disabled={saving}
                        className="mt-4 w-full rounded-xl bg-[#6957e8] py-2.5 text-sm font-semibold text-white transition hover:bg-[#5745d0]"
                    >
                        Submit Feedback
                    </button>
                </div>

                {/* Submitted Feedback */}
                {feedbackList.length > 0 && (
                    <div className="mt-8 max-w-2xl">
                        <h2 className="mb-4 text-lg font-semibold text-[#111126]">
                            Your Submitted Feedback
                        </h2>

                        <div className="space-y-3">
                            {feedbackList.map((item) => (
                                <div
                                    key={item.id}
                                    className="rounded-xl border border-gray-200 bg-white p-4"
                                >
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#111126]">
                      {item.category}
                    </span>

                                        <span className="text-xs text-gray-400">
                      {item.date}
                    </span>
                                    </div>

                                    <p className="mt-2 text-yellow-500">
                                        {"★".repeat(item.rating)}
                                        <span className="text-gray-300">
                      {"★".repeat(5 - item.rating)}
                    </span>
                                    </p>

                                    <p className="mt-2 break-words text-sm text-gray-600">
                                        {item.message}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

            </div>
        </WorkspaceLayout>
    );
}