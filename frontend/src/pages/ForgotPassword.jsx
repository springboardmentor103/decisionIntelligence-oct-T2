import { useState } from "react";
import { Link } from "react-router-dom";
import { authApi } from "../api";
import { errorMessage } from "../api/client";

const inputClass =
    "w-full rounded-xl border border-[#e5e1f0] bg-white px-4 py-2.5 text-sm outline-none focus:border-[#6957e8] focus:ring-2 focus:ring-purple-100";

/* Step 1: the user types their email; the backend emails a reset link (valid 30 minutes). */
export default function ForgotPassword() {
    const [email, setEmail] = useState(() => {
        try { return localStorage.getItem("dh_last_email") || ""; } catch { return ""; }
    });
    const [message, setMessage] = useState("");
    const [sent, setSent] = useState(false);
    const [loading, setLoading] = useState(false);

    const submit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setMessage("");
        try {
            await authApi.forgotPassword(email.trim());
            setSent(true);
        } catch (error) {
            setMessage(errorMessage(error));
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex min-h-screen items-center justify-center bg-[#f5f3fc] px-5">
            <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-xl">
                <Link to="/" className="text-xl font-bold text-[#6957e8]">✓ DecisionHub</Link>
                <h1 className="mt-6 text-2xl font-bold text-[#111126]">Forgot password?</h1>
                {sent ? (
                    <>
                        <p className="mt-3 rounded-lg bg-[#f5f3ff] px-3 py-3 text-sm text-[#6957e8]">
                            If an account exists for <b>{email}</b>, a reset link has been sent. It works for 30 minutes.
                            Check your spam folder too.
                        </p>
                        <Link to="/login" className="mt-5 block text-center text-sm font-semibold text-[#6957e8]">← Back to login</Link>
                    </>
                ) : (
                    <form onSubmit={submit} className="mt-4 space-y-4">
                        <p className="text-sm text-[#85849c]">Enter your email and we will send you a link to set a new password.</p>
                        <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
                               placeholder="you@example.com" className={inputClass} />
                        {message && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{message}</p>}
                        <button disabled={loading}
                                className="w-full rounded-xl bg-[#6957e8] py-3 font-bold text-white hover:bg-[#5846d4] disabled:opacity-60">
                            {loading ? "Sending..." : "Send reset link"}
                        </button>
                        <Link to="/login" className="block text-center text-sm text-[#85849c] hover:text-[#6957e8]">← Back to login</Link>
                    </form>
                )}
            </div>
        </div>
    );
}
