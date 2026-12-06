import { createContext, useContext } from "react";

/* Who is logged in. Read it anywhere with:  const { user, roles, isAdmin } = useAuth(); */
export const AuthContext = createContext({
    user: null,
    roles: [],
    isLoggedIn: false,
    isAdmin: false,
    isModerator: false,
});

export const useAuth = () => useContext(AuthContext);
