import { Routes, Route, Navigate } from "react-router-dom";

import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import CompareOptions from "./pages/CompareOptions";
import Feedback from "./pages/Feedback";
import Invitations from "./pages/Invitations";
import Dashboard from "./pages/Dashboard";
import CreateDecision from "./pages/CreateDecision";
import Polls from "./pages/Polls";

import DecisionBoards from "./pages/DecisionBoards";
import DecisionDetail from "./pages/DecisionDetail";

import Communities from "./pages/Communities";
import CommunityDetail from "./pages/CommunityDetail";
import Notifications from "./pages/Notifications";
import Reports from "./pages/Reports";
import Analytics from "./pages/Analytics";
import Moderation from "./pages/Moderation";
import Profile from "./pages/Profile";
import ProtectedRoute from "./components/ProtectedRoute";

const secure = (page) => <ProtectedRoute>{page}</ProtectedRoute>;

function App() {
    return (
        <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/compare-options" element={secure(<CompareOptions />)} />
            <Route path="/feedback" element={secure(<Feedback />)} />
            <Route path="/invitations" element={secure(<Invitations />)} />

            <Route path="/dashboard" element={secure(<Dashboard />)} />
            <Route path="/decisions" element={secure(<DecisionBoards />)} />
            <Route path="/decisions/:id" element={secure(<DecisionDetail />)} />
            <Route path="/create-decision" element={secure(<CreateDecision />)} />
            <Route path="/polls" element={secure(<Polls />)} />
            <Route path="/communities" element={secure(<Communities />)} />
            <Route path="/communities/:id" element={secure(<CommunityDetail />)} />
            <Route path="/notifications" element={secure(<Notifications />)} />
            <Route path="/reports" element={secure(<Reports />)} />
            <Route path="/analytics" element={secure(<Analytics />)} />
            <Route path="/moderation" element={secure(<Moderation />)} />
            <Route path="/profile" element={secure(<Profile />)} />

            <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
    );
}

export default App;
