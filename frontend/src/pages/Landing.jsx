import { Link, useNavigate } from "react-router-dom";
import { authApi } from "../api";
import { session } from "../api/client";

/* Home page, laid out like the Figma design: light + navy blocks, ONE "Get started" button. */
export default function Landing() {
    const loggedIn = session.isLoggedIn();
    const startLink = loggedIn ? "/dashboard" : "/login";
    const navigate = useNavigate();

    const logout = async () => {
        await authApi.logout();
        navigate("/login");
    };

    const logo = (
        <Link to="/" className="flex items-center gap-2.5 text-lg font-extrabold">
            <span className="grid h-[30px] w-[30px] place-items-center rounded-lg bg-[#6c5ce7] text-white">✓</span>
            DecisionHub
        </Link>
    );

    return (
        <div className="min-h-screen bg-[#f5f4fc] text-[#17172b]">

            {/* Top bar: logo + the only Get started button */}
            <nav className="mx-auto flex h-20 max-w-[1180px] items-center justify-between px-7">
                {logo}
                <div className="flex items-center gap-5">
                    {loggedIn && (
                        <button type="button" onClick={logout} className="text-xs font-bold hover:text-[#6c5ce7]">
                            Log out
                        </button>
                    )}
                    <Link to={startLink}
                          className="rounded-[10px] bg-[#6c5ce7] px-[17px] py-3 text-xs font-extrabold text-white transition hover:-translate-y-px hover:brightness-95">
                        {loggedIn ? "Dashboard" : "Get started"}
                    </Link>
                </div>
            </nav>

            {/* Hero */}
            <section className="mx-auto grid max-w-[1180px] items-center gap-12 px-7 pb-20 pt-10 md:min-h-[560px] md:grid-cols-[1.05fr_.95fr] md:gap-[70px] md:pt-12">
                <div>
                    <span className="text-[10px] font-extrabold uppercase tracking-[1px] text-[#6c5ce7]">
                        Collaborative decision-making
                    </span>
                    <h1 className="mb-5 mt-3 text-[clamp(40px,6vw,78px)] font-extrabold leading-[1.04] tracking-[-2px] md:tracking-[-4px]">
                        Make better decisions, <em className="not-italic text-[#6c5ce7]">together.</em>
                    </h1>
                    <p className="max-w-xl text-lg text-[#85859d]">
                        Compare your options and let friends or communities vote.
                    </p>
                </div>

                <div className="rounded-[22px] border border-[#e6e4ef] bg-white p-[30px] shadow-[0_25px_60px_#37305d18] md:rotate-[1.5deg]">
                    <span className="inline-block rounded-md bg-[#efedff] px-[9px] py-1.5 text-[10px] font-extrabold uppercase tracking-[1px] text-[#6c5ce7]">
                        Career decision
                    </span>
                    <h2 className="mb-1 mt-4 text-[22px] font-extrabold">Startup vs Corporate Job</h2>
                    <p className="mb-7 text-xs text-[#85859d]">Which offer should I take as a fresher?</p>

                    <div className="mb-2 flex justify-between text-xs"><b>Join the startup</b><strong>54%</strong></div>
                    <div className="h-[7px] overflow-hidden rounded-md bg-[#eceaf4]"><i className="block h-full w-[54%] rounded-md bg-[#6c5ce7]" /></div>

                    <div className="mb-2 mt-4 flex justify-between text-xs"><b>Take the corporate offer</b><strong>46%</strong></div>
                    <div className="h-[7px] overflow-hidden rounded-md bg-[#eceaf4]"><i className="block h-full w-[46%] rounded-md bg-[#ffba4a]" /></div>

                    <small className="mt-5 block text-[#85859d]">128 votes · 14 comments · closes in 2 days</small>
                </div>
            </section>

            {/* Compare / Vote / Decide strip */}
            <section className="mx-auto mb-20 grid max-w-[1120px] gap-4 px-5 md:grid-cols-3">
                {[
                    ["01", "Compare", "Score your options side by side.", "bg-[#6c5ce7] text-white"],
                    ["02", "Vote", "Invite people and see results live.", "bg-[#101025] text-white"],
                    ["03", "Decide", "Choose with confidence and advice.", "bg-[#ffba4a] text-[#101025]"],
                ].map(([n, title, text, color]) => (
                    <article key={n} className={`rounded-[18px] p-7 ${color}`}>
                        <b className="text-[10px] opacity-70">{n}</b>
                        <h3 className="mb-[7px] mt-6 text-[22px] font-extrabold">{title}</h3>
                        <p className="text-xs opacity-80">{text}</p>
                    </article>
                ))}
            </section>

            {/* How it works */}
            <section className="mx-auto max-w-[1120px] px-5 py-12 md:py-[70px]">
                <span className="text-[10px] font-extrabold uppercase tracking-[1px] text-[#6c5ce7]">How it works</span>
                <h2 className="mb-8 mt-2 max-w-[600px] text-[38px] font-extrabold leading-tight tracking-[-1.5px]">
                    From a hard choice to a clear answer
                </h2>
                <div className="grid gap-4 md:grid-cols-3">
                    {[
                        ["Create", "Create your board and add the options you are considering."],
                        ["Collaborate", "Invite trusted people or a community to weigh in."],
                        ["Decide", "Combine votes, scores and discussion to decide confidently."],
                    ].map(([title, text], i) => (
                        <article key={title} className="rounded-[18px] border border-[#e6e4ef] bg-white p-[25px]">
                            <span className="font-extrabold text-[#6c5ce7]">0{i + 1}</span>
                            <h3 className="mb-2 mt-[30px] font-extrabold">{title}</h3>
                            <p className="text-xs leading-relaxed text-[#85859d]">{text}</p>
                        </article>
                    ))}
                </div>
            </section>

            {/* Closing band */}
            <section className="mt-[70px] bg-[#101025] px-6 py-20 text-center text-white">
                <h2 className="mx-auto mb-3 max-w-[600px] text-[34px] font-extrabold leading-tight tracking-[-1.5px] md:text-[38px]">
                    Your next big decision does not have to be a lonely one.
                </h2>
                <p className="text-[#aaa9c2]">Start a board in minutes and bring in the people whose opinions you trust.</p>
            </section>

            {/* Footer (plain text, nothing clickable except the logo) */}
            <footer className="flex flex-col items-center justify-between gap-4 bg-[#0b0b1d] px-6 py-[30px] text-white md:flex-row md:px-[max(24px,calc((100%-1120px)/2))]">
                {logo}
                <span className="text-[10px] text-[#88879e]">About · Features · Privacy · Terms · Contact</span>
                <small className="text-[10px] text-[#88879e]">© {new Date().getFullYear()} DecisionHub</small>
            </footer>
        </div>
    );
}
