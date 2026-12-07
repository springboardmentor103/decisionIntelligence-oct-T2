import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it } from "vitest";
import ProtectedRoute from "./ProtectedRoute";
import { AuthContext } from "../context/auth";

const renderAt = (isLoggedIn) =>
    render(
        <AuthContext.Provider value={{ user: null, roles: [], isLoggedIn, isAdmin: false, isModerator: false }}>
            <MemoryRouter initialEntries={["/dashboard"]}>
                <Routes>
                    <Route path="/login" element={<p>Login page</p>} />
                    <Route path="/dashboard" element={<ProtectedRoute><p>Private dashboard</p></ProtectedRoute>} />
                </Routes>
            </MemoryRouter>
        </AuthContext.Provider>
    );

describe("ProtectedRoute", () => {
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
