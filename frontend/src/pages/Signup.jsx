
import { useState } from "react";
import { Link } from "react-router-dom";

export default function Signup() {
    const [message, setMessage] = useState("");

    const handleSubmit = (e) => {
        e.preventDefault();

        const password = e.target.password.value;
        const confirmPassword = e.target.confirmPassword.value;

        if (password !== confirmPassword) {
            setMessage("Passwords do not match.");
            return;
        }

        setMessage("Signup page is ready. Backend registration will be connected next.");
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
                        Make decisions better, together.
                    </h1>

                    <p className="mt-6 text-lg text-white/80 leading-relaxed">
                        Join a community where everyone can share ideas,
                        compare choices and make confident decisions.
                    </p>

                    <div className="mt-12 rounded-2xl bg-white/10 p-6">
                        <p className="text-xl font-semibold">
                            Your journey starts here.
                        </p>
                        <p className="mt-2 text-white/75">
                            Create your account and start collaborating.
                        </p>
                    </div>
                </div>

                {/* Signup Form */}
                <div className="p-8 md:p-14 flex flex-col justify-center">
                    <h2 className="text-3xl font-bold text-[#111126]">
                        Create an account
                    </h2>

                    <p className="mt-3 text-[#85849c]">
                        Sign up to get started with DecisionHub.
                    </p>

                    <form onSubmit={handleSubmit} className="mt-8 space-y-5">

                        <div>
                            <label className="block mb-2 font-semibold">
                                Full name
                            </label>
                            <input
                                type="text"
                                placeholder="Enter your full name"
                                required
                                className="w-full rounded-xl border border-[#e5e1f0] px-4 py-3 outline-none focus:border-[#6957e8]"
                            />
                        </div>

                        <div>
                            <label className="block mb-2 font-semibold">
                                Email address
                            </label>
                            <input
                                type="email"
                                placeholder="Enter your email"
                                required
                                className="w-full rounded-xl border border-[#e5e1f0] px-4 py-3 outline-none focus:border-[#6957e8]"
                            />
                        </div>

                        <div>
                            <label className="block mb-2 font-semibold">
                                Password
                            </label>
                            <input
                                name="password"
                                type="password"
                                placeholder="Create a password"
                                minLength={6}
                                required
                                className="w-full rounded-xl border border-[#e5e1f0] px-4 py-3 outline-none focus:border-[#6957e8]"
                            />
                        </div>

                        <div>
                            <label className="block mb-2 font-semibold">
                                Confirm password
                            </label>
                            <input
                                name="confirmPassword"
                                type="password"
                                placeholder="Confirm your password"
                                minLength={6}
                                required
                                className="w-full rounded-xl border border-[#e5e1f0] px-4 py-3 outline-none focus:border-[#6957e8]"
                            />
                        </div>

                        <button
                            type="submit"
                            className="w-full rounded-xl bg-[#6957e8] py-4 font-bold text-white hover:bg-[#5846d4]"
                        >
                            Create account
                        </button>
                    </form>

                    {message && (
                        <p className="mt-4 text-sm text-[#6957e8]">{message}</p>
                    )}

                    <p className="mt-7 text-center text-[#85849c]">
                        Already have an account?{" "}
                        <Link to="/login" className="font-bold text-[#6957e8]">
                            Log in
                        </Link>
                    </p>

                    <Link to="/" className="mt-5 text-center text-sm text-[#85849c] hover:text-[#6957e8]">
                        ← Back to Home
                    </Link>
                </div>
            </div>
        </div>
    );
}
