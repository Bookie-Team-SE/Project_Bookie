import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import axios from "axios";
import bookie from "../assets/bookie.png";
import libraryImage from "../assets/test.jpg";
import "../styles/auth.css";

export default function PasswordReset({ mode }) {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") || "";
  const isReset = mode === "reset";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [completed, setCompleted] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (isReset && password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      if (isReset) {
        await axios.post("http://localhost:3000/api/users/reset-password", {
          token,
          password,
        });
      } else {
        await axios.post("http://localhost:3000/api/users/forgot-password", {
          email,
        });
      }
      setCompleted(true);
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          (isReset
            ? "Could not reset your password. Request a new reset link."
            : "Could not send a reset email. Please try again.")
      );
    } finally {
      setLoading(false);
    }
  };

  const missingToken = isReset && !token;

  return (
    <main className="auth-container">
      <aside className="register-visual">
        <img
          className="register-visual__image"
          src={libraryImage}
          alt=""
          aria-hidden="true"
        />
        <div className="register-visual__content">
          <Link className="register-brand" to="/" aria-label="Bookie home">
            bookie<span>.</span>
          </Link>
          <div className="register-visual__copy">
            <span className="register-visual__eyebrow">YOUR ACCOUNT, SECURE</span>
            <h1>
              Back to your
              <br />
              next <em>chapter.</em>
            </h1>
            <p>
              A secure reset link will help you get back to the books and
              stories waiting on your shelf.
            </p>
          </div>
          <div className="register-visual__note">
            <span aria-hidden="true">✦</span>
            <span>One small step, then back to reading.</span>
          </div>
        </div>
      </aside>

      <section className="auth-card" aria-label="Password recovery">
        <div className="register-card-top">
          <img className="logo-image" src={bookie} alt="Bookie" />
          <p>
            Remembered it? <Link to="/login">Sign in</Link>
          </p>
        </div>

        {completed ? (
          <div className="register-success" role="status" aria-live="polite">
            <div className="register-success-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none">
                <path
                  d="m6 12.5 4 4L18.5 8"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <p className="register-success-eyebrow">
              {isReset ? "Password updated" : "Check your inbox"}
            </p>
            <h2>{isReset ? "You’re back in control." : "Look for your reset link."}</h2>
            <p className="register-success-description">
              {isReset
                ? "Your password has been changed. Sign in with your new password."
                : "If an account exists for that email, we sent a one-time password reset link. It expires in one hour."}
            </p>
            <Link className="auth-button" to="/login">
              Continue to login <span aria-hidden="true">→</span>
            </Link>
          </div>
        ) : missingToken ? (
          <div className="register-success">
            <p className="register-heading__eyebrow">RESET LINK REQUIRED</p>
            <h2>This reset link is incomplete.</h2>
            <p className="register-success-description">
              Request a fresh link and use the reset button in the email.
            </p>
            <Link className="auth-button" to="/forgot-password">
              Request a new link <span aria-hidden="true">→</span>
            </Link>
          </div>
        ) : (
          <>
            <div className="register-heading">
              <span className="register-heading__eyebrow">
                <span aria-hidden="true">✦</span>
                {isReset ? "SECURE PASSWORD RESET" : "ACCOUNT RECOVERY"}
              </span>
              <h2 id="password-recovery-title">
                {isReset ? "Choose a new password." : "Forgot your password?"}
              </h2>
              <p>
                {isReset
                  ? "Use a strong password you haven’t used before."
                  : "Enter your account email and we’ll send you a secure reset link."}
              </p>
            </div>

            <form className="register-form password-reset-form" onSubmit={handleSubmit}>
              {error && (
                <p className="error" role="alert">
                  {error}
                </p>
              )}

              {isReset ? (
                <div className="register-form-grid">
                  <div className="form-group">
                    <label htmlFor="reset-password">New password</label>
                    <input
                      id="reset-password"
                      type="password"
                      autoComplete="new-password"
                      minLength={8}
                      placeholder="At least 8 characters"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="reset-confirm-password">Confirm new password</label>
                    <input
                      id="reset-confirm-password"
                      type="password"
                      autoComplete="new-password"
                      minLength={8}
                      placeholder="Enter it one more time"
                      value={confirmPassword}
                      onChange={(event) => setConfirmPassword(event.target.value)}
                      required
                    />
                  </div>
                </div>
              ) : (
                <div className="register-form-grid">
                  <div className="form-group">
                    <label htmlFor="recovery-email">Email address</label>
                    <input
                      id="recovery-email"
                      type="email"
                      autoComplete="email"
                      placeholder="you@example.com"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      required
                    />
                  </div>
                </div>
              )}

              <button
                className="auth-button"
                type="submit"
                disabled={loading}
              >
                {loading
                  ? "Please wait..."
                  : isReset
                    ? "Update password"
                    : "Send reset link"}
                {!loading && <span aria-hidden="true">→</span>}
              </button>
            </form>

            {!isReset && (
              <p className="register-privacy">
                For your security, we never reveal whether an email is registered.
              </p>
            )}
          </>
        )}
      </section>
    </main>
  );
}
