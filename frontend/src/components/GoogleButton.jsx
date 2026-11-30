import { useEffect, useRef } from "react";

/* "Continue with Google".
   We draw our own button (so it matches the site design) and place Google's real sign-in button invisibly on top of it.
   The click goes to Google's button, which gives us a signed ID token (the "credential"). */
const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;

let scriptPromise = null;
function loadGoogleScript() {
    if (window.google?.accounts?.id) return Promise.resolve();
    if (!scriptPromise) {
        scriptPromise = new Promise((resolve, reject) => {
            const script = document.createElement("script");
            script.src = "https://accounts.google.com/gsi/client";
            script.async = true;
            script.onload = resolve;
            script.onerror = () => {
                scriptPromise = null;
                reject(new Error("Could not load Google"));
            };
            document.head.appendChild(script);
        });
    }
    return scriptPromise;
}

// Size of the button that Google draws (size "large"); we stretch it to cover our button.
const GOOGLE_W = 400;
const GOOGLE_H = 40;

function GoogleLogo() {
    return (
        <svg viewBox="0 0 48 48" className="h-5 w-5 shrink-0" aria-hidden="true">
            <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
            <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
            <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
            <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
        </svg>
    );
}

const LOOK = "relative h-12 w-full overflow-hidden rounded-xl border border-[#e5e1f0] bg-white transition hover:bg-[#faf9ff]";
const LABEL = "pointer-events-none absolute inset-0 flex items-center justify-center gap-3 text-[15px] font-semibold text-[#3c3a4f]";

export default function GoogleButton({ onCredential, onError }) {
    const wrap = useRef(null);
    const overlay = useRef(null);
    const handlers = useRef({ onCredential, onError });

    useEffect(() => {
        handlers.current = { onCredential, onError };
    });

    useEffect(() => {
        if (!CLIENT_ID) return undefined;
        let cancelled = false;

        // Stretch Google's button so it covers our whole button exactly.
        const fit = () => {
            if (!wrap.current || !overlay.current) return;
            const sx = wrap.current.clientWidth / GOOGLE_W;
            const sy = wrap.current.clientHeight / GOOGLE_H;
            overlay.current.style.transform = `scale(${sx}, ${sy})`;
        };

        loadGoogleScript()
            .then(() => {
                if (cancelled || !overlay.current) return;
                window.google.accounts.id.initialize({
                    client_id: CLIENT_ID,
                    callback: (response) => handlers.current.onCredential(response.credential),
                });
                overlay.current.innerHTML = "";
                window.google.accounts.id.renderButton(overlay.current, {
                    type: "standard",
                    theme: "outline",
                    size: "large",
                    text: "continue_with",
                    shape: "rectangular",
                    width: GOOGLE_W,
                });
                fit();
            })
            .catch(() => handlers.current.onError("Could not load Google sign-in. Check your internet connection."));

        window.addEventListener("resize", fit);
        return () => {
            cancelled = true;
            window.removeEventListener("resize", fit);
        };
    }, []);

    if (!CLIENT_ID) {
        return (
            <button type="button"
                    onClick={() => onError("Google sign-in is not configured. Add VITE_GOOGLE_CLIENT_ID to frontend/.env and restart npm run dev.")}
                    className={LOOK}>
                <span className={LABEL}><GoogleLogo />Continue with Google</span>
            </button>
        );
    }

    return (
        <div ref={wrap} className={LOOK}>
            <span className={LABEL}><GoogleLogo />Continue with Google</span>
            {/* Google's real button: invisible, but it receives the click */}
            <div ref={overlay} className="absolute left-0 top-0 opacity-[0.01]"
                 style={{ width: GOOGLE_W, height: GOOGLE_H, transformOrigin: "0 0" }} />
        </div>
    );
}
