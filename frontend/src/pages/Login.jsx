
import { useState } from "react";
import { Link } from "react-router-dom";

export default function Login() {
    const [message, setMessage] = useState("");

    const handleSubmit = (e) => {
        e.preventDefault();

        setMessage(
            "Login form is ready. Backend authentication will be connected next."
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

                    <h1 className="text-4xl md:text-5xl font-bold">
                        Welcome back!
                    </h1>

                    <p className="mt-7 text-lg text-white/80 leading-relaxed">
                        Continue your journey towards smarter decisions.
                        Collaborate, compare and decide together.
                    </p>

                    <div className="mt-9 rounded-2xl bg-white/10 p-6">

                        <p className="text-xl font-semibold">
                            Better decisions start together.
                        </p>

                        <p className="mt-2 text-white/75">
                            Your ideas. Your community. Your decisions.
                        </p>

                    </div>
                </div>

                {/* RIGHT SECTION */}
                <div className="p-7 md:p-9 lg:p-10 flex flex-col justify-center">

                    {/* LOGIN / SIGNUP TABS */}
                    <div className="flex items-center rounded-xl bg-[#f1effb] p-1 mb-6">

                        <Link
                            to="/login"
                            className="w-1/2 text-center py-3 rounded-lg bg-white shadow-sm border border-[#e5e1f0] font-semibold text-[#6957e8]"
                        >
                            Log in
                        </Link>

                        <Link
                            to="/signup"
                            className="w-1/2 text-center py-3 rounded-lg font-semibold text-[#85849c] hover:text-[#6957e8] transition"
                        >
                            Sign up
                        </Link>

                    </div>

                    <h2 className="text-2xl md:text-3xl font-bold text-[#111126]">
                        Log in to your account
                    </h2>

                    <p className="mt-2 text-[#85849c]">
                        Enter your details to access your account.
                    </p>

                    <form onSubmit={handleSubmit} className="mt-5 space-y-4">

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
                                className="w-full rounded-xl border border-[#e5e1f0] bg-[#eaf0fc] px-4 py-3.5 outline-none focus:border-[#6957e8]"
                            />
                        </div>

                        {/* PASSWORD */}
                        <div>
                            <label className="block mb-2 text-sm font-semibold">
                                Password
                            </label>

                            <input
                                name="password"
                                type="password"
                                placeholder="Enter your password"
                                required
                                className="w-full rounded-xl border border-[#e5e1f0] bg-[#eaf0fc] px-4 py-3.5 outline-none focus:border-[#6957e8]"
                            />
                        </div>

                        {/* LOGIN BUTTON */}
                        <button
                            type="submit"
                            className="w-full rounded-xl bg-[#6957e8] py-3.5 font-bold text-white hover:bg-[#5846d4] transition"
                        >
                            Log in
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

                    {/* GOOGLE LOGIN */}
                    <button
                        type="button"
                        onClick={() => setMessage("Google login will be connected next.")}
                        className="w-full rounded-xl border border-[#e5e1f0] py-3 flex items-center justify-center gap-3 font-semibold hover:bg-[#f9f8fd] transition"
                    >
                        <span className="text-xl font-bold text-[#4285F4]">
                            G
                        </span>
                        Log in with Google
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
