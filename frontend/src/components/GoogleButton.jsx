import { useEffect, useRef } from "react";

/* "Continue with Google". Uses Google's own sign-in button, which gives us a signed ID token (the "credential"). */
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

export default function GoogleButton({ onCredential, onError }) {
    const box = useRef(null);
    const handlers = useRef({ onCredential, onError });

    useEffect(() => {
        handlers.current = { onCredential, onError };
    });

    useEffect(() => {
        if (!CLIENT_ID) return undefined;
        let cancelled = false;

        loadGoogleScript()
            .then(() => {
                if (cancelled || !box.current) return;
                window.google.accounts.id.initialize({
                    client_id: CLIENT_ID,
                    callback: (response) => handlers.current.onCredential(response.credential),
                });
                box.current.innerHTML = "";
                window.google.accounts.id.renderButton(box.current, {
                    type: "standard",
                    theme: "outline",
                    size: "large",
                    text: "continue_with",
                    shape: "rectangular",
                    width: Math.min(400, Math.max(200, box.current.clientWidth)),
                });
            })
            .catch(() => handlers.current.onError("Could not load Google sign-in. Check your internet connection."));

        return () => {
            cancelled = true;
        };
    }, []);

    if (!CLIENT_ID) {
        return (
            <button type="button"
                    onClick={() => onError("Google sign-in is not configured. Add VITE_GOOGLE_CLIENT_ID to frontend/.env and restart npm run dev.")}
                    className="flex w-full items-center justify-center gap-3 rounded-xl border border-[#e5e1f0] bg-white py-3 text-sm font-semibold text-[#3c3a4f] hover:bg-[#faf9ff]">
                Continue with Google
            </button>
        );
    }

    return <div ref={box} className="flex min-h-[44px] w-full justify-center" />;
}
