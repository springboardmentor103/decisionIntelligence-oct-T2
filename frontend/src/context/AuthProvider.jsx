import { useEffect, useMemo, useState } from "react";
import { accountRoles } from "../api";
import { session } from "../api/client";
import { AuthContext } from "./auth";

const read = () => ({ user: session.user(), loggedIn: session.isLoggedIn() });

/* Keeps the logged-in user in React state. It updates when someone logs in or out here
   ("dh:session-changed") or in another browser tab ("storage"). */
export default function AuthProvider({ children }) {
    const [state, setState] = useState(read);

    useEffect(() => {
        const sync = () => setState(read());
        window.addEventListener("dh:session-changed", sync);
        window.addEventListener("storage", sync);
        return () => {
            window.removeEventListener("dh:session-changed", sync);
            window.removeEventListener("storage", sync);
        };
    }, []);

    const value = useMemo(() => {
        const roles = accountRoles(state.user);
        return {
            user: state.user,
            roles,
            isLoggedIn: state.loggedIn,
            isAdmin: roles.includes("ADMIN"),
            isModerator: roles.includes("MODERATOR"),
        };
    }, [state]);

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
