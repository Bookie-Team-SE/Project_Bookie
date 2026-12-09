import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import { API_BASE_URL } from "../data/catalog";
import bookie from "../assets/bookie.png";
import libraryImage from "../assets/test.jpg";
import "../styles/auth.css";

function Register() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    username: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [registered, setRegistered] = useState(false);

  const handleChange = (event) => {
    setFormData({
      ...formData,
      [event.target.name]: event.target.value,
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    const username = formData.username.trim();
    if (username.length < 3 || username.length > 50) {
      setError("Username must be between 3 and 50 characters.");
      return;
    }

    setLoading(true);
    try {
      await axios.post(`${API_BASE_URL}/users/register`, {
        username,
        email: formData.email,
        password: formData.password,
      });
      setRegistered(true);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Registration failed.");
    } finally {
      setLoading(false);
    }
  };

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
            <span className="register-visual__eyebrow">A HOME FOR EVERY READER</span>
            <h1>
              Every reader
              <br />
              belongs <em>here.</em>
            </h1>
            <p>
              Find a little inspiration, discover a new favorite, and make room
              for one more chapter.
            </p>
          </div>
          <div className="register-visual__note">
            <span aria-hidden="true">✦</span>
            <span>Make time for a story that stays with you.</span>
          </div>
        </div>
      </aside>

      <section className="auth-card" aria-label="Bookie account registration">
        <div className="register-card-top">
          <img className="logo-image" src={bookie} alt="Bookie" />
          {!registered && (
            <p>
              Already a member? <Link to="/login">Sign in</Link>
            </p>
          )}
        </div>

        {registered ? (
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
            <p className="register-success-eyebrow">Account created</p>
            <h2>Welcome to Bookie, {formData.username.trim()}!</h2>
            <p className="register-success-description">
              Your account is ready. Sign in to explore and manage your
              favorite books.
            </p>
            <p className="register-success-email">
              Confirmation for <strong>{formData.email.trim()}</strong>
            </p>
            <button
              type="button"
              className="auth-button register-success-button"
              onClick={() => navigate("/login")}
            >
              Continue to login <span aria-hidden="true">→</span>
            </button>
          </div>
        ) : (
          <>
            <div className="register-heading">
              <span className="register-heading__eyebrow">
                <span aria-hidden="true">✦</span> CREATE YOUR FREE ACCOUNT
              </span>
              <h2 id="register-title">Start your next chapter.</h2>
              <p>Join Bookie and find the books you’ll want to keep close.</p>
            </div>

            <form className="register-form" onSubmit={handleSubmit}>
              {error && (
                <p className="error" role="alert">
                  {error}
                </p>
              )}

              <div className="register-form-grid">
                <div className="form-group">
                  <label htmlFor="register-username">Username</label>
                  <input
                    id="register-username"
                    type="text"
                    name="username"
                    placeholder="Choose a username"
                    value={formData.username}
                    onChange={handleChange}
                    autoComplete="username"
                    minLength={3}
                    maxLength={50}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="register-email">Email address</label>
                  <input
                    id="register-email"
                    type="email"
                    name="email"
                    placeholder="you@example.com"
                    value={formData.email}
                    onChange={handleChange}
                    autoComplete="email"
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="register-password">Password</label>
                  <input
                    id="register-password"
                    type="password"
                    name="password"
                    placeholder="At least 8 characters"
                    value={formData.password}
                    onChange={handleChange}
                    autoComplete="new-password"
                    minLength={8}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="register-confirm-password">
                    Confirm password
                  </label>
                  <input
                    id="register-confirm-password"
                    type="password"
                    name="confirmPassword"
                    placeholder="Enter it one more time"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    autoComplete="new-password"
                    minLength={8}
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                className="auth-button"
                disabled={loading}
              >
                {loading ? "Creating your account..." : "Create account"}
                {!loading && <span aria-hidden="true">→</span>}
              </button>
            </form>

            <p className="register-privacy">
              Your details are used only to create your Bookie account.
            </p>
          </>
        )}
      </section>
    </main>
  );
}

export default Register;
