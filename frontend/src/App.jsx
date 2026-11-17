
import { Routes, Route, Navigate } from "react-router-dom";

import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Signup from "./pages/Signup";

import Dashboard from "./pages/Dashboard";
import CreateDecision from "./pages/CreateDecision";
import Polls from "./pages/Polls";
import DecisionBoards from "./pages/DecisionBoards";
import Communities from "./pages/Communities";
import Notifications from "./pages/Notifications";
import Reports from "./pages/Reports";
import Profile from "./pages/Profile";

function App() {
        return (
            <Routes>

                    {/* PUBLIC PAGES */}
                    <Route path="/" element={<Landing />} />
                    <Route path="/login" element={<Login />} />
                    <Route path="/signup" element={<Signup />} />

                    {/* DASHBOARD PAGES */}
                    <Route path="/dashboard" element={<Dashboard />} />
                    <Route path="/decisions" element={<DecisionBoards />} />
                    <Route path="/create-decision" element={<CreateDecision />} />
                    <Route path="/polls" element={<Polls />} />
                    <Route path="/communities" element={<Communities />} />
                    <Route path="/notifications" element={<Notifications />} />
                    <Route path="/reports" element={<Reports />} />
                    <Route path="/profile" element={<Profile />} />

                    {/* INVALID ROUTES */}
                    <Route path="*" element={<Navigate to="/" replace />} />

            </Routes>
        );
}

export default App;
