import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it } from "vitest";
import ProtectedRoute from "./ProtectedRoute";

// ProtectedRoute checks the saved login (the access token in the browser), so the tests set or clear it.
const renderAt = (isLoggedIn) => {
    if (isLoggedIn) localStorage.setItem("dh_access", "token");
    else localStorage.removeItem("dh_access");
    return render(
        <MemoryRouter initialEntries={["/dashboard"]}>
            <Routes>
                <Route path="/login" element={<p>Login page</p>} />
                <Route path="/dashboard" element={<ProtectedRoute><p>Private dashboard</p></ProtectedRoute>} />
            </Routes>
        </MemoryRouter>
    );
};

describe("ProtectedRoute", () => {
    afterEach(() => localStorage.clear());

    it("sends a visitor who is not logged in to the login page", () => {
        renderAt(false);
        expect(screen.getByText("Login page")).toBeInTheDocument();
        expect(screen.queryByText("Private dashboard")).not.toBeInTheDocument();
    });

    it("shows the page to a logged-in user", () => {
        renderAt(true);
        expect(screen.getByText("Private dashboard")).toBeInTheDocument();
    });
});
