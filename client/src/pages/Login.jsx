import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

import { ArrowRightIcon, LockIcon, LogoMark, MailIcon } from "../components/Icons";
import { useAuth } from "../hooks/useAuth";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function EyeIcon({ open }) {
  return (
    <svg viewBox="0 0 24 24" width={15} height={15} fill="none"
      stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"
      strokeLinejoin="round" aria-hidden="true">
      {open ? (
        <>
          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8Z" />
          <circle cx="12" cy="12" r="3" />
        </>
      ) : (
        <>
          <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
          <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
          <line x1="1" y1="1" x2="23" y2="23" />
        </>
      )}
    </svg>
  );
}

function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, isAuthenticated } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const destination = location.state?.from || "/dashboard";

  useEffect(() => {
    if (isAuthenticated && !isSubmitting) navigate("/dashboard", { replace: true });
  }, [isAuthenticated, isSubmitting, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail) {
      setError("Please enter your email address.");
      return;
    }
    if (!EMAIL_RE.test(cleanEmail)) {
      setError("Please enter a valid email address.");
      return;
    }
    if (!password) {
      setError("Please enter your password.");
      return;
    }

    try {
      setIsSubmitting(true);
      await login({ email: cleanEmail, password });
      navigate(destination, { replace: true });
    } catch (err) {
      setError(err.message || "Login failed. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-decoration auth-decoration-one" />
      <div className="auth-decoration auth-decoration-two" />

      <div className="auth-container">
        {/* Brand */}
        <div className="auth-brand">
          <Link to="/" className="brand-link">
            <div className="brand-symbol"><LogoMark size={22} /></div>
            <div className="brand-details">
              <strong>Viva<span>Mate</span></strong>
              <small>AI Learning Companion</small>
            </div>
          </Link>
        </div>

        <div className="auth-card">
          {/* Heading */}
          <div className="auth-heading">
            <span className="auth-eyebrow">WELCOME BACK</span>
            <h1>Sign in to your account</h1>
            <p>Continue your learning journey with VivaMate AI.</p>
          </div>

          {/* Error */}
          {error && (
            <div className="form-error" role="alert" aria-live="assertive">
              <span className="form-error-icon" aria-hidden="true">!</span>
              {error}
            </div>
          )}

          {/* Form */}
          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <label htmlFor="login-email">
              Email address
              <div className="input-wrapper">
                <span aria-hidden="true"><MailIcon size={14} /></span>
                <input
                  id="login-email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  aria-required="true"
                />
              </div>
            </label>

            <label htmlFor="login-password">
              Password
              <div className="input-wrapper">
                <span aria-hidden="true"><LockIcon size={14} /></span>
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  aria-required="true"
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  <EyeIcon open={showPassword} />
                </button>
              </div>
            </label>

            <div className="auth-form-options">
              <Link to="/forgot-password" className="forgot-button">
                Forgot password?
              </Link>
            </div>

            <button
              type="submit"
              className="auth-submit-button"
              disabled={isSubmitting}
              aria-busy={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <span className="btn-spinner" aria-hidden="true" />
                  Signing in...
                </>
              ) : (
                <>
                  Sign In
                  <span aria-hidden="true"><ArrowRightIcon size={14} /></span>
                </>
              )}
            </button>
          </form>

          <p className="auth-bottom-text">
            Don&apos;t have an account?{" "}
            <Link to="/signup">Create one free</Link>
          </p>
        </div>

        <p className="auth-footer-text">
          Secure account access &bull; VivaMate AI
        </p>
      </div>
    </div>
  );
}

export default Login;
