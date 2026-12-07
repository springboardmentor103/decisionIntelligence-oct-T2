import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { authApi } from "../api";
import { API_URL, errorMessage, lastEmail, session } from "../api/client";
import GoogleButton from "../components/GoogleButton";

const inputClass =
    "w-full rounded-xl border border-[#e5e1f0] bg-white px-4 py-2.5 text-sm outline-none focus:border-[#6957e8] focus:ring-2 focus:ring-purple-100";
const labelClass = "mb-1 block text-sm font-semibold";

/* One page for both "Log in" and "Sign up". The page never scrolls: it always fits the screen. */
export default function AuthPage({ initialMode = "login" }) {
    const navigate = useNavigate();
    const [mode, setMode] = useState(initialMode);
    const [fullName, setFullName] = useState("");
    const [email, setEmail] = useState(initialMode === "login" ? lastEmail() : "");
    const [password, setPassword] = useState("");
    const [confirm, setConfirm] = useState("");
    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(false);

    // Wake the backend and the database while the person types, so pressing "Log in" is quick.
    useEffect(() => {
        fetch(`${API_URL}/health`).catch(() => {});
    }, []);

    const isLogin = mode === "login";
    const [current, setCurrent] = useState(session.user());
    const loggedIn = session.isLoggedIn();

    const logoutCurrent = async () => {
        await authApi.logout();
        setCurrent(null);
        setMessage("");
    };

    const switchMode = (next) => {
        setMode(next);
        setMessage("");
        setEmail(next === "login" ? lastEmail() : "");
        setPassword("");
        setConfirm("");
        navigate(next === "login" ? "/login" : "/signup", { replace: true });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setMessage("");

        if (!isLogin) {
            if (password !== confirm) {
                setMessage("Passwords do not match.");
                return;
            }
            // Same rule as the backend: 8-72 characters with an uppercase letter, a lowercase letter and a digit.
            if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,72}$/.test(password)) {
                setMessage("Password needs 8+ characters with an uppercase letter, a lowercase letter and a digit.");
                return;
            }
        }

        setLoading(true);
        try {
            if (isLogin) await authApi.login(email.trim(), password);
            else await authApi.register(fullName.trim(), email.trim(), password, confirm);
            navigate("/dashboard");
        } catch (error) {
            setMessage(errorMessage(error));
        } finally {
            setLoading(false);
        }
    };

    // Google gives us a signed token; the backend checks it and returns our own login tokens.
    const handleGoogleCredential = async (credential) => {
        setMessage("");
        setLoading(true);
        try {
            await authApi.google(credential);
            navigate("/dashboard");
        } catch (error) {
            setMessage(errorMessage(error));
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex h-screen items-center justify-center overflow-hidden bg-[#f5f3fc] px-5 py-4">
            <div className="grid h-[600px] max-h-full w-full max-w-5xl overflow-hidden rounded-3xl bg-white shadow-xl md:grid-cols-2">

                {/* Left: brand */}
                <div className="hidden flex-col justify-center bg-[#6957e8] p-10 text-white md:flex">
                    <Link to="/" className="mb-10 text-2xl font-bold">✓ DecisionHub</Link>
                    <h1 className="text-4xl font-bold leading-tight">
                        {isLogin ? "Welcome back!" : "Make decisions better, together."}
                    </h1>
                    <p className="mt-5 text-lg leading-relaxed text-white/80">
                        {isLogin
                            ? "Continue your journey towards smarter decisions. Collaborate, compare and decide together."
                            : "Join a community where everyone can share ideas, compare choices and make confident decisions."}
                    </p>
                    <div className="mt-8 rounded-2xl bg-white/10 p-5">
                        <p className="text-lg font-semibold">
                            {isLogin ? "Better decisions start together." : "Your journey starts here."}
                        </p>
                        <p className="mt-1 text-white/75">
                            {isLogin ? "Your ideas. Your community. Your decisions." : "Create your account and start collaborating."}
                        </p>
                    </div>
                </div>

                {/* Right: form */}
                <div className="flex flex-col justify-center overflow-y-auto p-6 md:p-8">

                    {loggedIn && (
                        <div className="mb-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
                            You are already logged in{current?.fullName ? ` as ${current.fullName}` : ""}.
                            <div className="mt-2 flex gap-3">
                                <Link to="/dashboard" className="font-semibold underline">Go to dashboard</Link>
                                <button type="button" onClick={logoutCurrent} className="font-semibold underline">
                                    Log out to use another account
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Log in / Sign up switch */}
                    <div className="grid grid-cols-2 rounded-xl bg-[#f1eefb] p-1">
                        {[["login", "Log in"], ["signup", "Sign up"]].map(([value, label]) => (
                            <button
                                key={value}
                                type="button"
                                onClick={() => switchMode(value)}
                                className={`rounded-lg py-2.5 text-sm font-bold transition ${
                                    mode === value ? "bg-white text-[#6957e8] shadow" : "text-[#77748d] hover:text-[#6957e8]"
                                }`}
                            >
                                {label}
                            </button>
                        ))}
                    </div>

                    <h2 className="mt-5 text-2xl font-bold text-[#111126]">
                        {isLogin ? "Log in to your account" : "Create an account"}
                    </h2>
                    <p className="mt-1 text-sm text-[#85849c]">
                        {isLogin ? "Enter your details to access your account." : "Sign up to get started with DecisionHub."}
                    </p>

                    <form onSubmit={handleSubmit} className="mt-4 space-y-3">
                        {!isLogin && (
                            <div>
                                <label className={labelClass}>Full name</label>
                                <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)}
                                       placeholder="Enter your full name" required className={inputClass} />
                            </div>
                        )}

                        <div>
                            <label className={labelClass}>Email address</label>
                            <input type="email" name="dh-email" value={email} onChange={(e) => setEmail(e.target.value)}
                                   placeholder="Enter your email" required autoComplete="off" className={inputClass} />
                        </div>

                        <div className={isLogin ? "" : "grid grid-cols-2 gap-3"}>
                            <div>
                                <label className={labelClass}>Password</label>
                                <input type="password" name="dh-password" value={password} onChange={(e) => setPassword(e.target.value)}
                                       autoComplete="new-password"
                                       placeholder={isLogin ? "Enter your password" : "Create a password"}
                                       minLength={isLogin ? undefined : 8} required className={inputClass} />
                                {isLogin && (
                                    <div className="mt-1 text-right">
                                        <Link to="/forgot-password" className="text-sm font-semibold text-[#6957e8] hover:underline">Forgot password?</Link>
                                    </div>
                                )}
                            </div>
                            {!isLogin && (
                                <div>
                                    <label className={labelClass}>Confirm password</label>
                                    <input type="password" name="dh-confirm" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)}
                                           placeholder="Confirm password" minLength={8} required className={inputClass} />
                                </div>
                            )}
                        </div>

                        <button type="submit" disabled={loading}
                                className="w-full rounded-xl bg-[#6957e8] py-3 font-bold text-white hover:bg-[#5846d4] disabled:opacity-60">
                            {loading ? "Please wait..." : isLogin ? "Log in" : "Create account"}
                        </button>
                    </form>

                    {message && <p className="mt-3 rounded-lg bg-[#f5f3ff] px-3 py-2 text-sm text-[#6957e8]">{message}</p>}

                    <div className="my-4 flex items-center gap-3 text-xs text-[#a19eb5]">
                        <span className="h-px flex-1 bg-[#e5e1f0]" /> OR <span className="h-px flex-1 bg-[#e5e1f0]" />
                    </div>

                    <GoogleButton onCredential={handleGoogleCredential} onError={setMessage} />

                    <Link to="/" className="mt-4 text-center text-sm text-[#85849c] hover:text-[#6957e8]">← Back to Home</Link>
                </div>
            </div>
        </div>
    );
}
