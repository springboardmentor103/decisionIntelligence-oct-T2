
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

export default function Login() {
    const [message, setMessage] = useState("");
    const navigate = useNavigate();

    const handleSubmit = (e) => {
        e.preventDefault();

        setMessage("Login successful! Redirecting to Dashboard...");

        // Navigate to Dashboard
        navigate("/dashboard");
    };

    return (
        <div className="min-h-screen bg-[#f5f3fc] flex items-center justify-center px-5 py-12">
            <div className="w-full max-w-5xl grid md:grid-cols-2 bg-white rounded-3xl shadow-xl overflow-hidden">

                {/* Left Section */}
                <div className="bg-[#6957e8] p-10 md:p-14 text-white flex flex-col justify-center">
                    <Link to="/" className="text-2xl font-bold mb-16">
                        ✓ DecisionHub
                    </Link>

                    <h1 className="text-4xl md:text-5xl font-bold leading-tight">
                        Welcome back!
                    </h1>

                    <p className="mt-6 text-white/80 text-lg leading-relaxed">
                        Continue your journey towards smarter decisions.
                        Collaborate, compare and decide together.
                    </p>

                    <div className="mt-12 rounded-2xl bg-white/10 p-6">
                        <p className="text-xl font-semibold">
                            Better decisions start together.
                        </p>
                        <p className="mt-2 text-white/75">
                            Your ideas. Your community. Your decisions.
                        </p>
                    </div>
                </div>

                {/* Login Form */}
                <div className="p-8 md:p-14 flex flex-col justify-center">
                    <h2 className="text-3xl font-bold text-[#111126]">
                        Log in
                    </h2>

                    <p className="mt-3 text-[#85849c]">
                        Enter your details to access your account.
                    </p>

                    <form onSubmit={handleSubmit} className="mt-9 space-y-6">

                        <div>
                            <label className="block mb-2 font-semibold text-[#111126]">
                                Email address
                            </label>

                            <input
                                type="email"
                                placeholder="Enter your email"
                                required
                                className="w-full rounded-xl border border-[#e5e1f0] px-4 py-4 outline-none focus:border-[#6957e8]"
                            />
                        </div>

                        <div>
                            <label className="block mb-2 font-semibold text-[#111126]">
                                Password
                            </label>

                            <input
                                type="password"
                                placeholder="Enter your password"
                                required
                                className="w-full rounded-xl border border-[#e5e1f0] px-4 py-4 outline-none focus:border-[#6957e8]"
                            />
                        </div>

                        <div className="flex items-center justify-between text-sm">
                            <label className="flex items-center gap-2 text-[#85849c]">
                                <input
                                    type="checkbox"
                                    className="accent-[#6957e8]"
                                />
                                Remember me
                            </label>

                            <button
                                type="button"
                                className="font-semibold text-[#6957e8]"
                            >
                                Forgot password?
                            </button>
                        </div>

                        <button
                            type="submit"
                            className="w-full rounded-xl bg-[#6957e8] py-4 font-bold text-white hover:bg-[#5846d4]"
                        >
                            Log in
                        </button>
                    </form>

                    {message && (
                        <p className="mt-4 text-sm text-[#6957e8]">
                            {message}
                        </p>
                    )}

                    <p className="mt-8 text-center text-[#85849c]">
                        Don't have an account?{" "}
                        <Link
                            to="/signup"
                            className="font-bold text-[#6957e8]"
                        >
                            Sign up
                        </Link>
                    </p>

                    <Link
                        to="/"
                        className="mt-6 text-center text-sm text-[#85849c] hover:text-[#6957e8]"
                    >
                        ← Back to Home
                    </Link>
                </div>
            </div>
        </div>
    );
}
