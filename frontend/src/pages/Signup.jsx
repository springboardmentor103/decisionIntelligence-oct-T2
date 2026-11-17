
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

        setMessage(
            "Signup page is ready. Backend registration will be connected next."
        );
    };

    return (
        <div className="min-h-screen bg-[#f5f3fc] flex items-center justify-center px-4 py-5">

            <div className="w-full max-w-6xl min-h-[675px] grid md:grid-cols-2 bg-white rounded-[28px] shadow-xl overflow-hidden">

                {/* LEFT SECTION */}
                <div className="bg-[#6957e8] p-8 md:p-12 lg:p-11 text-white flex flex-col justify-center">

                    <Link to="/" className="text-2xl font-bold mb-12">
                        ✓ DecisionHub
                    </Link>

                    <h1 className="text-3xl md:text-4xl font-bold leading-tight">
                        Make decisions better,
                        <br />
                        together.
                    </h1>

                    <p className="mt-7 text-lg text-white/80 leading-relaxed">
                        Join a community where everyone can share ideas,
                        compare choices and make confident decisions.
                    </p>

                    <div className="mt-9 rounded-2xl bg-white/10 p-6">
                        <p className="text-xl font-semibold">
                            Your journey starts here.
                        </p>

                        <p className="mt-2 text-white/75">
                            Create your account and start collaborating.
                        </p>
                    </div>
                </div>

                {/* RIGHT SECTION */}
                <div className="p-7 md:p-9 lg:p-10 flex flex-col justify-center">

                    {/* LOGIN / SIGNUP TABS */}
                    <div className="flex items-center rounded-xl bg-[#f1effb] p-1 mb-6">

                        <Link
                            to="/login"
                            className="w-1/2 text-center py-3 rounded-lg font-semibold text-[#85849c] hover:text-[#6957e8] transition"
                        >
                            Log in
                        </Link>

                        <Link
                            to="/signup"
                            className="w-1/2 text-center py-3 rounded-lg bg-white shadow-sm border border-[#e5e1f0] font-semibold text-[#6957e8]"
                        >
                            Sign up
                        </Link>
                    </div>

                    <h2 className="text-2xl md:text-3xl font-bold text-[#111126]">
                        Create an account
                    </h2>

                    <p className="mt-2 text-[#85849c]">
                        Sign up to get started with DecisionHub.
                    </p>

                    <form onSubmit={handleSubmit} className="mt-5 space-y-3">

                        {/* FULL NAME */}
                        <div>
                            <label className="block mb-2 text-sm font-semibold">
                                Full name
                            </label>

                            <input
                                name="fullName"
                                type="text"
                                placeholder="Enter your full name"
                                required
                                className="w-full rounded-xl border border-[#e5e1f0] px-4 py-3 outline-none focus:border-[#6957e8]"
                            />
                        </div>

                        {/* EMAIL */}
                        <div>
                            <label className="block mb-2 text-sm font-semibold">
                                Email address
                            </label>

                            <input
                                name="email"
                                type="email"
                                placeholder="Enter your email"
                                required
                                className="w-full rounded-xl border border-[#e5e1f0] bg-[#eaf0fc] px-4 py-3 outline-none focus:border-[#6957e8]"
                            />
                        </div>

                        {/* PASSWORD FIELDS */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">

                            <div>
                                <label className="block mb-2 text-sm font-semibold">
                                    Password
                                </label>

                                <input
                                    name="password"
                                    type="password"
                                    placeholder="Create password"
                                    minLength={6}
                                    required
                                    className="w-full min-w-0 rounded-xl border border-[#e5e1f0] bg-[#eaf0fc] px-4 py-3 outline-none focus:border-[#6957e8]"
                                />
                            </div>

                            <div>
                                <label className="block mb-2 text-sm font-semibold">
                                    Confirm password
                                </label>

                                <input
                                    name="confirmPassword"
                                    type="password"
                                    placeholder="Confirm password"
                                    minLength={6}
                                    required
                                    className="w-full min-w-0 rounded-xl border border-[#e5e1f0] px-4 py-3 outline-none focus:border-[#6957e8]"
                                />
                            </div>

                        </div>

                        {/* SUBMIT */}
                        <button
                            type="submit"
                            className="w-full rounded-xl bg-[#6957e8] py-3.5 font-bold text-white hover:bg-[#5846d4] transition"
                        >
                            Create account
                        </button>

                    </form>

                    {message && (
                        <p className="mt-3 text-sm text-[#6957e8]">
                            {message}
                        </p>
                    )}

                    {/* OR */}
                    <div className="flex items-center gap-3 my-5">
                        <div className="flex-1 h-px bg-[#e5e1f0]"></div>
                        <span className="text-sm text-[#85849c]">OR</span>
                        <div className="flex-1 h-px bg-[#e5e1f0]"></div>
                    </div>

                    {/* GOOGLE SIGNUP */}
                    <button
                        type="button"
                        onClick={() => setMessage("Google signup will be connected next.")}
                        className="w-full rounded-xl border border-[#e5e1f0] py-3 flex items-center justify-center gap-3 font-semibold hover:bg-[#f9f8fd] transition"
                    >
                        <span className="text-xl font-bold text-[#4285F4]">
                            G
                        </span>
                        Sign up with Google
                    </button>

                    {/* BACK HOME */}
                    <Link
                        to="/"
                        className="mt-5 text-center text-sm text-[#85849c] hover:text-[#6957e8]"
                    >
                        ← Back to Home
                    </Link>

                </div>
            </div>
        </div>
    );
}
