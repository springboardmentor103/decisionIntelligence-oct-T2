import { Navigate } from "react-router-dom";
import { session } from "../api/client";

// Pages inside this wrapper need a logged-in user, otherwise we go to the login page.
export default function ProtectedRoute({ children }) {
    if (!session.isLoggedIn()) return <Navigate to="/login" replace />;
    return children;
}
