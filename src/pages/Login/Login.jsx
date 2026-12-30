import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import useAuth from "../../hooks/useAuth";
import { errorMessage } from "../../services/api";
import styles from "../../layouts/AuthLayout.module.css";

const REMEMBER_EMAIL_KEY = "roamy-remember-email";

export default function Login() {
  const { login } = useAuth();
  const nav = useNavigate();
  const location = useLocation();
  const { state } = location;

  const [f, setF] = useState(() => {
    try {
      return { email: window.localStorage.getItem(REMEMBER_EMAIL_KEY) || "", password: "" };
    } catch {
      return { email: "", password: "" };
    }
  });
  const [rememberMe, setRememberMe] = useState(() => {
    try {
      return Boolean(window.localStorage.getItem(REMEMBER_EMAIL_KEY));
    } catch {
      return false;
    }
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      try {
        if (rememberMe && f.email.trim()) {
          window.localStorage.setItem(REMEMBER_EMAIL_KEY, f.email.trim());
        } else {
          window.localStorage.removeItem(REMEMBER_EMAIL_KEY);
        }
      } catch {
        // Ignore storage errors
      }
      const loggedUser = await login(f.email, f.password);
      const defaultTarget =
        location.pathname === "/admin/login" && loggedUser?.role !== "CUSTOMER"
          ? "/admin"
          : "/home";
      nav(state?.from || defaultTarget, { replace: true });
    } catch (ex) {
      setError(errorMessage(ex));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <h1 className={`${styles.heading} ${styles.stagger1}`}>Welcome Back</h1>
      <p className={`${styles.subtitle} ${styles.stagger1}`}>
        Your next adventure begins here.
      </p>

      {error && (
        <div className={styles.alertError} role="alert">
          {error}
        </div>
      )}

      <form className={styles.form} onSubmit={submit}>
        <div className={`${styles.fieldGroup} ${styles.stagger2}`}>
          <label htmlFor="rv-login-email" className={styles.fieldLabel}>
            Email / Username *
          </label>
          <div className={styles.inputShell}>
            <span className={styles.inputIcon} aria-hidden="true">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <rect x="3" y="5" width="18" height="14" rx="2.5" />
                <path d="m3 7 9 6 9-6" />
              </svg>
            </span>
            <input
              id="rv-login-email"
              type="email"
              required
              autoFocus
              autoComplete="email"
              className={styles.inputField}
              placeholder="you@example.com"
              value={f.email}
              onChange={(e) => setF((prev) => ({ ...prev, email: e.target.value }))}
            />
          </div>
        </div>

        <div className={`${styles.fieldGroup} ${styles.stagger3}`}>
          <label htmlFor="rv-login-password" className={styles.fieldLabel}>
            Password *
          </label>
          <div className={styles.inputShell}>
            <span className={styles.inputIcon} aria-hidden="true">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <rect x="4" y="11" width="16" height="10" rx="2.5" />
                <path d="M8 11V7a4 4 0 0 1 8 0v4" />
              </svg>
            </span>
            <input
              id="rv-login-password"
              type={showPassword ? "text" : "password"}
              required
              autoComplete="current-password"
              className={`${styles.inputField} ${styles.inputPassword}`}
              placeholder="Enter your password"
              value={f.password}
              onChange={(e) => setF((prev) => ({ ...prev, password: e.target.value }))}
            />
            <button
              type="button"
              className={styles.eyeToggleBtn}
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
            >
              {showPassword ? (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <path d="M17.94 17.94A10.94 10.94 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                  <line x1="1" y1="1" x2="23" y2="23" />
                </svg>
              ) : (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
              )}
            </button>
          </div>
        </div>

        <div className={`${styles.utilityRow} ${styles.stagger4}`}>
          <label className={styles.rememberLabel}>
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
            />
            <span>Remember me</span>
          </label>

          <Link
            to="/forgot-password"
            state={f.email.trim() ? { email: f.email.trim().toLowerCase() } : undefined}
            className={styles.forgotLink}
          >
            Forgot Password?
          </Link>
        </div>

        <button
          type="submit"
          className={`${styles.submitBtn} ${styles.stagger4}`}
          disabled={busy}
        >
          {busy ? (
            <span className={styles.loadingRow}>
              <span className={styles.spinner} aria-hidden="true" />
              <span>SIGNING IN...</span>
            </span>
          ) : (
            <span>LOGIN</span>
          )}
        </button>
      </form>

      <p className={`${styles.footerText} ${styles.stagger4}`}>
        New to Roamy Vibes?{" "}
        <Link to="/register" className={styles.switchRouteLink}>
          Create Account
        </Link>
      </p>
    </>
  );
}
