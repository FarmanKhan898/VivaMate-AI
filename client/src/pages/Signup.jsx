import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  ArrowRightIcon,
  CheckIcon,
  LockIcon,
  LogoMark,
  MailIcon,
  ProfileIcon,
} from "../components/Icons";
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

function StrengthItem({ met, label }) {
  return (
    <span className={`strength-item${met ? " strength-met" : ""}`}>
      <span className="strength-dot" aria-hidden="true">
        {met ? <CheckIcon size={9} /> : "○"}
      </span>
      {label}
    </span>
  );
}

function Signup() {
  const navigate = useNavigate();
  const { signup, isAuthenticated } = useAuth();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [agreeToTerms, setAgreeToTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [confirmTouched, setConfirmTouched] = useState(false);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isAuthenticated && !isSubmitting) navigate("/dashboard", { replace: true });
  }, [isAuthenticated, isSubmitting, navigate]);

  const checks = {
    length: password.length >= 8,
    upper: /[A-Z]/.test(password),
    lower: /[a-z]/.test(password),
    number: /\d/.test(password),
    special: /[^A-Za-z0-9]/.test(password),
  };
  const allChecksMet = Object.values(checks).every(Boolean);
  const confirmMatch = password === confirmPassword;
  const showConfirmFeedback = confirmTouched && confirmPassword.length > 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanName) { setError("Please enter your full name."); return; }
    if (!cleanEmail) { setError("Please enter your email address."); return; }
    if (!EMAIL_RE.test(cleanEmail)) { setError("Please enter a valid email address."); return; }
    if (!password) { setError("Please enter a password."); return; }
    if (!allChecksMet) {
      setError("Password must be 8+ characters with uppercase, lowercase, number, and special character.");
      return;
    }
    if (!confirmPassword) { setError("Please confirm your password."); return; }
    if (password !== confirmPassword) { setError("Passwords do not match."); return; }
    if (!agreeToTerms) { setError("Please agree to the terms and privacy policy."); return; }

    try {
      setIsSubmitting(true);
      await signup({ name: cleanName, email: cleanEmail, password });
      navigate("/onboarding", { replace: true });
    } catch (err) {
      setError(err.message || "Signup failed. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-decoration auth-decoration-one" />
      <div className="auth-decoration auth-decoration-two" />

      <div className="auth-container signup-container">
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

        <div className="auth-card signup-card">
          {/* Heading */}
          <div className="auth-heading">
            <span className="auth-eyebrow">GET STARTED</span>
            <h1>Create your account</h1>
            <p>Start organizing your academic life today.</p>
          </div>

          {/* Error */}
          {error && (
            <div className="form-error" role="alert" aria-live="assertive">
              <span className="form-error-icon" aria-hidden="true">!</span>
              {error}
            </div>
          )}

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            {/* Full name */}
            <label htmlFor="signup-name">
              Full name
              <div className="input-wrapper">
                <span aria-hidden="true"><ProfileIcon size={14} /></span>
                <input
                  id="signup-name"
                  type="text"
                  placeholder="Muhammad Farman"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="name"
                  aria-required="true"
                />
              </div>
            </label>

            {/* Email */}
            <label htmlFor="signup-email">
              Email address
              <div className="input-wrapper">
                <span aria-hidden="true"><MailIcon size={14} /></span>
                <input
                  id="signup-email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  aria-required="true"
                />
              </div>
            </label>

            {/* Password */}
            <label htmlFor="signup-password">
              Password
              <div className="input-wrapper">
                <span aria-hidden="true"><LockIcon size={14} /></span>
                <input
                  id="signup-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="At least 8 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="new-password"
                  aria-required="true"
                  aria-describedby="password-strength"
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

            {/* Strength */}
            <div
              id="password-strength"
              className="password-strength-grid"
              aria-live="polite"
              aria-label="Password requirements"
            >
              <StrengthItem met={checks.length} label="8+ chars" />
              <StrengthItem met={checks.upper} label="Uppercase" />
              <StrengthItem met={checks.lower} label="Lowercase" />
              <StrengthItem met={checks.number} label="Number" />
              <StrengthItem met={checks.special} label="Special" />
            </div>

            {/* Confirm password */}
            <label htmlFor="signup-confirm">
              Confirm password
              <div className="input-wrapper">
                <span aria-hidden="true"><LockIcon size={14} /></span>
                <input
                  id="signup-confirm"
                  type={showConfirm ? "text" : "password"}
                  placeholder="Repeat your password"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (!confirmTouched) setConfirmTouched(true);
                  }}
                  autoComplete="new-password"
                  aria-required="true"
                  aria-invalid={showConfirmFeedback && !confirmMatch ? "true" : undefined}
                  aria-describedby="confirm-feedback"
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowConfirm((v) => !v)}
                  aria-label={showConfirm ? "Hide confirm password" : "Show confirm password"}
                >
                  <EyeIcon open={showConfirm} />
                </button>
              </div>
            </label>

            {/* Live confirm feedback */}
            {showConfirmFeedback && (
              <p
                id="confirm-feedback"
                className={`confirm-feedback ${confirmMatch ? "match" : "mismatch"}`}
                aria-live="polite"
              >
                {confirmMatch
                  ? <><CheckIcon size={11} /> Passwords match</>
                  : "Passwords do not match"}
              </p>
            )}

            {/* Terms */}
            <label className="terms-option" htmlFor="signup-terms">
              <input
                id="signup-terms"
                type="checkbox"
                checked={agreeToTerms}
                onChange={(e) => setAgreeToTerms(e.target.checked)}
              />
              <span>I agree to the terms and privacy policy.</span>
            </label>

            <button
              type="submit"
              className="auth-submit-button"
              disabled={isSubmitting}
              aria-busy={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <span className="btn-spinner" aria-hidden="true" />
                  Creating account...
                </>
              ) : (
                <>
                  Create Account
                  <span aria-hidden="true"><ArrowRightIcon size={14} /></span>
                </>
              )}
            </button>
          </form>

          <p className="auth-bottom-text">
            Already have an account?{" "}
            <Link to="/login">Sign in</Link>
          </p>
        </div>

        <p className="auth-footer-text">
          Secure account access &bull; VivaMate AI
        </p>
      </div>
    </div>
  );
}

export default Signup;
