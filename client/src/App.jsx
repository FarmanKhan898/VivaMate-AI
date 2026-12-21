import { BrowserRouter, Link, Navigate, Route, Routes } from "react-router-dom";
import "./App.css";

import Layout from "./components/Layout";
import ProtectedRoute from "./components/ProtectedRoute";
import { AuthProvider } from "./context/AuthContext.jsx";
import { ThemeProvider } from "./context/ThemeContext";

import Home from "./pages/Home";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Dashboard from "./pages/Dashboard";
import Courses from "./pages/Courses";
import Tasks from "./pages/Tasks";
import Quizzes from "./pages/Quizzes";
import Assistant from "./pages/Assistant";
import Profile from "./pages/Profile";
import Documents from "./pages/Documents";
import DocumentWorkspace from "./pages/DocumentWorkspace";
import History from "./pages/History";
import Analytics from "./pages/Analytics";
import Settings from "./pages/Settings";
import ForgotPassword from "./pages/ForgotPassword";
import Onboarding from "./pages/Onboarding";

function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route element={<ProtectedRoute />}>
              <Route path="/onboarding" element={<Onboarding />} />
              <Route element={<Layout />}>
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/courses" element={<Courses />} />
                <Route path="/documents" element={<Documents mode="library" />} />
                <Route path="/study-studio" element={<Documents mode="studio" />} />
                <Route path="/flashcards" element={<Documents mode="flashcards" />} />
                <Route path="/documents/:documentId" element={<DocumentWorkspace />} />
                <Route path="/tasks" element={<Tasks />} />
                <Route path="/quizzes" element={<Quizzes />} />
                <Route path="/viva-practice" element={<Quizzes mode="viva" />} />
                <Route path="/assistant" element={<Assistant />} />
                <Route path="/history" element={<History />} />
                <Route path="/analytics" element={<Analytics />} />
                <Route path="/profile" element={<Profile />} />
                <Route path="/settings" element={<Settings />} />
              </Route>
            </Route>

            <Route path="*" element={<Navigate to="/404" replace />} />
            <Route path="/404" element={<div className="page-not-found"><h1>404</h1><p>Page not found.</p><Link to="/dashboard">Back to dashboard</Link></div>} />
          </Routes>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}

export default App;
