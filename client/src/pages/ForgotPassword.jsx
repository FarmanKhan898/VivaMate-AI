import { Link } from "react-router-dom";
import { ArrowRightIcon, LogoMark } from "../components/Icons";

function ForgotPassword() {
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
            <h1>Password recovery is unavailable</h1>
            <p>Secure email recovery has not been configured for this deployment. No password reset was sent or performed.</p>
          </div>
          <div className="auth-actions-row">
            <Link to="/login" className="auth-submit-button proceed-link">
              Return to sign in
              <span><ArrowRightIcon size={14} /></span>
            </Link>
          </div>
          <p className="auth-bottom-text">New to VivaMate? <Link to="/signup">Create an account</Link></p>
        </div>
      </div>
    </div>
  );
}

export default ForgotPassword;
