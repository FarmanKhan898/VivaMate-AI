import { useState } from "react";
import { Link } from "react-router-dom";

import { ArrowRightIcon, LogoMark, MailIcon } from "../components/Icons";

function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [step, setStep] = useState("email");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleRequestReset = (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Please provide a valid email address.");
      return;
    }

    setStep("reset");
    setSuccess("Demo mode: this screen simulates a password reset request for " + email.trim());
  };

  const handleResetPassword = (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (newPassword.length < 8 || !/[A-Z]/.test(newPassword) || !/[a-z]/.test(newPassword) || !/\d/.test(newPassword)) {
      setError("Password must be at least 8 characters and include uppercase, lowercase, and a number.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setStep("success");
    setSuccess("Your password has been reset for this demo flow. You can now sign in.");
  };

  return (
    <div className="auth-page">
      <div className="auth-decoration auth-decoration-one" />
      <div className="auth-decoration auth-decoration-two" />

      <div className="auth-container">
        <div className="auth-brand">
          <Link to="/" className="brand-link">
            <div className="brand-symbol"><LogoMark size={20} /></div>
            <div className="brand-details">
              <strong>Viva<span>Mate</span></strong>
              <small>AI Learning Companion</small>
            </div>
          </Link>
        </div>

        <div className="auth-card">
          <div className="auth-heading">
            <span className="auth-eyebrow">ACCOUNT RECOVERY</span>
            <h1>{step === "success" ? "Password updated" : "Reset your password"}</h1>
            <p>
              {step === "success"
                ? "Your demo account is ready to use again."
                : "This is a frontend-only demo reset flow for VivaMate."}
            </p>
          </div>

          {error && <div className="form-error">{error}</div>}
          {success && <div className="form-success">{success}</div>}

          {step === "email" && (
            <form className="auth-form" onSubmit={handleRequestReset}>
              <label>
                Email address
                <div className="input-wrapper">
                  <span><MailIcon size={14} /></span>
                  <input
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="you@example.com"
                  />
                </div>
              </label>

              <button type="submit" className="auth-submit-button">
                Continue
                <span><ArrowRightIcon size={14} /></span>
              </button>
            </form>
          )}

          {step === "reset" && (
            <form className="auth-form" onSubmit={handleResetPassword}>
              <label>
                New password
                <div className="input-wrapper">
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(event) => setNewPassword(event.target.value)}
                    placeholder="Create a new password"
                  />
                </div>
              </label>

              <label>
                Confirm password
                <div className="input-wrapper">
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    placeholder="Repeat your new password"
                  />
                </div>
              </label>

              <button type="submit" className="auth-submit-button">
                Reset password
                <span><ArrowRightIcon size={14} /></span>
              </button>
            </form>
          )}

          {step === "success" && (
            <div className="auth-actions-row">
              <Link to="/login" className="auth-submit-button proceed-link">
                Go to sign in
                <span><ArrowRightIcon size={14} /></span>
              </Link>
            </div>
          )}

          <p className="auth-bottom-text">
            Back to <Link to="/login">login</Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default ForgotPassword;
