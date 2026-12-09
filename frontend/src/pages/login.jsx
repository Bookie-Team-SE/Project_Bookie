import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import { API_BASE_URL } from "../data/catalog";
import bookie from "../assets/bookie.png";
import "../styles/login.css";
import libraryImage from "../assets/test.jpg";

function Login() {
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const email = formData.email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Enter a valid email address.");
      return;
    }
    if (!formData.password) {
      setError("Enter your password.");
      return;
    }

    setLoading(true);

    try {
      const response = await axios.post(
        `${API_BASE_URL}/users/login`,
        { ...formData, email }
      );

      if (!response.data?.token || !response.data?.user) {
        throw new Error("The server did not return a valid login session.");
      }

      localStorage.setItem("bookieToken", response.data.token);
      localStorage.setItem("bookieUser", JSON.stringify(response.data.user));

      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          (err.request
            ? "Cannot connect to the server. Check that the backend is running."
            : err.message || "Login failed.")
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">

      {/* LEFT SIDE - LOGIN FORM */}
      <div className="login-left">
        <div className="login-content">

          {/* Logo */}
          <div className="login-logo">
            <img
              src={bookie}
              alt="Biblion Logo"
              className="login-logo-image"
            />
          </div>

          {/* Welcome Text */}
          <div className="welcome-section">
            <h1>Welcome Back, Grace</h1>
            <p>
              Welcome back to Biblion! Please enter your details
            </p>
          </div>

          {/* Welcome Banner */}
          <div className="login-welcome-banner">

            <div className="welcome-message">
              <h3>Your Library Awaits</h3>
              <p>
                Sign in to explore, borrow, and manage your
                favorite books.
              </p>
            </div>
          </div>

          {/* Login Form */}
          <form onSubmit={handleSubmit} noValidate>
            {error && <p className="login-error" role="alert">{error}</p>}

            {/* Email */}
            <div className="form-group">
              <label htmlFor="email">Email</label>
              <input
                type="email"
                id="email"
                name="email"
                placeholder="Enter your email"
                value={formData.email}
                onChange={handleChange}
                required
              />
            </div>

            {/* Password */}
            <div className="form-group">
              <label htmlFor="password">Password</label>

              <div className="password-wrapper">
                <input
                  type={showPassword ? "text" : "password"}
                  id="password"
                  name="password"
                  placeholder="Enter your password"
                  value={formData.password}
                  onChange={handleChange}
                  required
                />

                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  <i
                    className={
                      showPassword
                        ? "fa-solid fa-eye"
                        : "fa-solid fa-eye-slash"
                    }
                  ></i>
                </button>
              </div>
            </div>

            {/* Remember Me / Forgot Password */}
            <div className="login-options">
              <label className="remember-option">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                <span>Remember for 30 days</span>
              </label>

              <Link to="/forgot-password">
                Forgot password?
              </Link>
            </div>

            {/* Login Button */}
            <button type="submit" className="login-button" disabled={loading}>
              {loading ? "Logging in..." : "Log In"}
            </button>

          </form>

          {/* Register */}
          <div className="register-section">
            <p>
              Don’t have an account?
              <Link to="/register"> Register for free</Link>
            </p>
          </div>

        </div>
      </div>

      {/* RIGHT SIDE - IMAGE */}
      <div className="login-right">
        <img
          src={libraryImage}
          alt="Books and library"
          className="login-background"
        />
      </div>

    </div>
  );
}

export default Login;
