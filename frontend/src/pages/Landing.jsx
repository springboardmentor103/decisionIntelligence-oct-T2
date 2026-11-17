
import { Link } from "react-router-dom";

export default function Landing() {
    return (
        <div className="min-h-screen bg-[#f5f3fc] text-[#111126]">

            {/* NAVBAR */}
            <nav className="mx-auto flex max-w-[1380px] items-center justify-between px-6 py-6">

                {/* LOGO */}
                <Link to="/" className="flex items-center gap-3">

                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#6957e8] text-3xl font-bold text-white">
                        ✓
                    </span>

                    <span className="text-2xl font-bold">
                        DecisionHub
                    </span>

                </Link>

                {/* ONLY GET STARTED BUTTON */}
                <Link
                    to="/signup"
                    className="rounded-xl bg-[#6957e8] px-7 py-5 font-bold text-white hover:bg-[#5846d4] transition"
                >
                    Get started
                </Link>

            </nav>

            {/* HERO SECTION */}
            <section className="mx-auto grid max-w-[1380px] items-center gap-14 px-6 py-10 md:grid-cols-2 md:py-8">

                {/* LEFT CONTENT */}
                <div>

                    <p className="mb-8 text-sm font-bold tracking-widest text-[#6957e8]">
                        COLLABORATIVE DECISION-MAKING
                    </p>

                    <h1 className="text-5xl font-normal leading-tight tracking-tight md:text-7xl">
                        Make better
                        <br />
                        decisions,
                        <span className="block text-[#6957e8]">
                            together.
                        </span>
                    </h1>

                    <p className="mt-8 max-w-xl text-lg leading-relaxed text-[#85849c]">
                        Compare your options and let friends or communities vote.
                    </p>

                </div>

                {/* RIGHT POLL CARD */}
                <div className="rounded-[28px] border border-[#e5e1f0] bg-white p-8 shadow-2xl shadow-[#17152b]/10 md:p-11">

                    <span className="rounded-lg bg-[#eeeaff] px-4 py-2 text-xs font-bold tracking-wider text-[#6957e8]">
                        CAREER DECISION
                    </span>

                    <h2 className="mt-8 text-2xl md:text-3xl font-medium">
                        Startup vs Corporate Job
                    </h2>

                    <p className="mt-2 text-sm text-[#85849c]">
                        Which offer should I take as a fresher?
                    </p>

                    {/* OPTION 1 */}
                    <div className="mt-12">

                        <div className="flex justify-between font-semibold">
                            <span>Join the startup</span>
                            <span>54%</span>
                        </div>

                        <div className="mt-4 h-2 rounded-full bg-[#eeeaf5]">
                            <div className="h-2 w-[54%] rounded-full bg-[#6957e8]" />
                        </div>

                    </div>

                    {/* OPTION 2 */}
                    <div className="mt-8">

                        <div className="flex justify-between font-semibold">
                            <span>Take the corporate offer</span>
                            <span>46%</span>
                        </div>

                        <div className="mt-4 h-2 rounded-full bg-[#eeeaf5]">
                            <div className="h-2 w-[46%] rounded-full bg-[#ffba45]" />
                        </div>

                    </div>

                    {/* POLL DETAILS */}
                    <p className="mt-9 text-sm text-[#85849c]">
                        128 votes · 14 comments · closes in 2 days
                    </p>

                </div>

            </section>

            {/* FEATURES SECTION */}
            <section className="mx-auto grid max-w-[1380px] gap-5 px-6 py-16 md:grid-cols-3">

                {/* FEATURE 1 */}
                <div className="rounded-3xl bg-[#6957e8] p-9 text-white">

                    <p className="text-sm font-bold">01</p>

                    <h3 className="mt-10 text-3xl">
                        Compare
                    </h3>

                    <p className="mt-3 text-white/80">
                        Score your options side by side.
                    </p>

                </div>

                {/* FEATURE 2 */}
                <div className="rounded-3xl bg-[#111126] p-9 text-white">

                    <p className="text-sm font-bold text-white/70">
                        02
                    </p>

                    <h3 className="mt-10 text-3xl">
                        Vote
                    </h3>

                    <p className="mt-3 text-white/75">
                        Invite people and see results live.
                    </p>

                </div>

                {/* FEATURE 3 */}
                <div className="rounded-3xl bg-[#ffba45] p-9 text-[#111126]">

                    <p className="text-sm font-bold">
                        03
                    </p>

                    <h3 className="mt-10 text-3xl">
                        Decide
                    </h3>

                    <p className="mt-3 text-[#111126]/75">
                        Choose with confidence and advice.
                    </p>

                </div>

            </section>

            {/* HOW IT WORKS */}
            <section className="mx-auto max-w-[1380px] px-6 py-20">

                <p className="font-bold tracking-widest text-[#6957e8]">
                    HOW IT WORKS
                </p>

                <h2 className="mt-6 text-4xl md:text-5xl">
                    From a hard choice to a clear answer
                </h2>

                <div className="mt-14 grid gap-5 md:grid-cols-3">

                    {[
                        [
                            "01",
                            "Create",
                            "Create your board and add the options you are considering."
                        ],
                        [
                            "02",
                            "Collaborate",
                            "Invite trusted people or a community to weigh in."
                        ],
                        [
                            "03",
                            "Decide",
                            "Combine votes, scores and discussion to decide confidently."
                        ]
                    ].map(([number, title, description]) => (

                        <div
                            key={number}
                            className="rounded-3xl border border-[#e5e1f0] bg-white p-8"
                        >

                            <p className="text-xl font-bold text-[#6957e8]">
                                {number}
                            </p>

                            <h3 className="mt-8 text-2xl">
                                {title}
                            </h3>

                            <p className="mt-3 leading-relaxed text-[#85849c]">
                                {description}
                            </p>

                        </div>

                    ))}

                </div>

            </section>

            {/* FINAL CTA SECTION */}
            <section className="bg-[#111126] px-6 py-24 text-center text-white">

                <h2 className="mx-auto max-w-3xl text-4xl leading-tight md:text-5xl">
                    Your next big decision does not have to be a lonely one.
                </h2>

                <p className="mt-7 text-lg text-[#b5b2d0]">
                    Start a board in minutes and bring in the people whose opinions you trust.
                </p>

                <Link
                    to="/signup"
                    className="mt-10 inline-block rounded-xl bg-[#6957e8] px-8 py-4 font-bold text-white hover:bg-[#5846d4] transition"
                >
                    Get started free
                </Link>

            </section>

        </div>
    );
}
