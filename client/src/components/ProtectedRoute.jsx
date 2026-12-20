import { useEffect, useState } from "react";
import { Navigate, Outlet, useLocation, useNavigate } from "react-router-dom";
import { api } from "../api";
import { clearUserSession, isUserLoggedIn, updateStoredUserId } from "../utils/session";

function ProtectedRoute() {
  const location = useLocation();
  const navigate = useNavigate();
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState(() => isUserLoggedIn() ? "checking" : "signed-out");

  useEffect(() => {
    const onSessionExpired = () => {
      setStatus("signed-out");
      navigate("/login", { replace: true, state: { from: location.pathname } });
    };
    window.addEventListener("vivamate:session-expired", onSessionExpired);
    return () => window.removeEventListener("vivamate:session-expired", onSessionExpired);
  }, [location.pathname, navigate]);

  useEffect(() => {
    if (!isUserLoggedIn()) {
      return undefined;
    }

    let active = true;
    api.getProfile()
      .then(({ user }) => {
        if (!active) return;
        updateStoredUserId(user);
        setStatus("signed-in");
      })
      .catch((error) => {
        if (!active) return;
        if (error.status === 401 || error.status === 404) {
          clearUserSession();
          setStatus("signed-out");
        } else {
          setStatus("unavailable");
        }
      });

    return () => { active = false; };
  }, [attempt]);

  if (status === "signed-out") {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (status === "checking") {
    return <main className="auth-session-check" role="status" aria-live="polite">Checking your sign-in…</main>;
  }

  if (status === "unavailable") {
    return (
      <main className="auth-session-check" role="alert">
        <h1>Can’t verify your sign-in</h1>
        <p>VivaMate couldn’t reach the backend. Start the backend and try again.</p>
        <button type="button" className="auth-submit-button" onClick={() => { setStatus("checking"); setAttempt((value) => value + 1); }}>Try again</button>
        <button type="button" className="secondary-button" onClick={() => { clearUserSession(); setStatus("signed-out"); }}>Sign in again</button>
      </main>
    );
  }

  return <Outlet />;
}

export default ProtectedRoute;
