import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { authApi } from "../api";
import { errorMessage } from "../api/client";

const inputClass =
    "w-full rounded-xl border border-[#e5e1f0] bg-white px-4 py-2.5 text-sm outline-none focus:border-[#6957e8] focus:ring-2 focus:ring-purple-100";

/* Step 2: opened from the emailed link  /reset-password?token=...  The user chooses a new password. */
export default function ResetPassword() {
    const [params] = useSearchParams();
    const token = params.get("token") || "";
    const navigate = useNavigate();
    const [password, setPassword] = useState("");
    const [confirm, setConfirm] = useState("");
    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(false);
    const [done, setDone] = useState(false);

    const submit = async (e) => {
        e.preventDefault();
        setMessage("");
        if (password !== confirm) return setMessage("Passwords do not match.");
        if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,72}$/.test(password)) {
            return setMessage("Password needs 8+ characters with an uppercase letter, a lowercase letter and a digit.");
        }
        setLoading(true);
        try {
            await authApi.resetPassword(token, password, confirm);
            setDone(true);
            setTimeout(() => navigate("/login"), 2500);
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
                <h1 className="mt-6 text-2xl font-bold text-[#111126]">Set a new password</h1>
                {!token ? (
                    <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
                        This link is not valid. <Link to="/forgot-password" className="font-semibold underline">Request a new one</Link>.
                    </p>
                ) : done ? (
                    <p className="mt-4 rounded-lg bg-green-50 px-3 py-3 text-sm text-green-700">
                        Password changed. Taking you to login...
                    </p>
                ) : (
                    <form onSubmit={submit} className="mt-4 space-y-4">
                        <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)}
                               placeholder="New password" className={inputClass} />
                        <input type="password" required value={confirm} onChange={(e) => setConfirm(e.target.value)}
                               placeholder="Confirm new password" className={inputClass} />
                        {message && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{message}</p>}
                        <button disabled={loading}
                                className="w-full rounded-xl bg-[#6957e8] py-3 font-bold text-white hover:bg-[#5846d4] disabled:opacity-60">
                            {loading ? "Saving..." : "Change password"}
                        </button>
                    </form>
                )}
            </div>
        </div>
    );
}
