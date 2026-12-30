import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import useAuth from "../../hooks/useAuth";
import { errorMessage } from "../../services/api";
import styles from "../../layouts/AuthLayout.module.css";

export default function Register() {
  const { register } = useAuth();
  const nav = useNavigate();
  const [f, setF] = useState({ name: "", email: "", mobile: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const set = (k) => (e) => setF((prev) => ({ ...prev, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await register({ ...f, mobile: f.mobile || null });
      nav("/home", { replace: true });
    } catch (ex) {
      setError(errorMessage(ex));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <h1 className={`${styles.heading} ${styles.stagger1}`}>Begin Your Journey</h1>
      <p className={`${styles.subtitle} ${styles.stagger1}`}>
        Create your Roamy Vibes account to unlock curated escapes.
      </p>

      {error && (
        <div className={styles.alertError} role="alert">
          {error}
        </div>
      )}

      <form className={styles.form} onSubmit={submit}>
        <div className={`${styles.fieldGroup} ${styles.stagger2}`}>
          <label htmlFor="rv-reg-name" className={styles.fieldLabel}>
            Full Name *
          </label>
          <div className={styles.inputShell}>
            <span className={styles.inputIcon} aria-hidden="true">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </svg>
            </span>
            <input
              id="rv-reg-name"
              type="text"
              required
              autoFocus
              autoComplete="name"
              className={styles.inputField}
              placeholder="Your full name"
              value={f.name}
              onChange={set("name")}
            />
          </div>
        </div>

        <div className={`${styles.fieldGroup} ${styles.stagger2}`}>
          <label htmlFor="rv-reg-email" className={styles.fieldLabel}>
            Email *
          </label>
          <div className={styles.inputShell}>
            <span className={styles.inputIcon} aria-hidden="true">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <rect x="3" y="5" width="18" height="14" rx="2.5" />
                <path d="m3 7 9 6 9-6" />
              </svg>
            </span>
            <input
              id="rv-reg-email"
              type="email"
              required
              autoComplete="email"
              className={styles.inputField}
              placeholder="you@example.com"
              value={f.email}
              onChange={set("email")}
            />
          </div>
        </div>

        <div className={`${styles.fieldGroup} ${styles.stagger3}`}>
          <label htmlFor="rv-reg-mobile" className={styles.fieldLabel}>
            Mobile
          </label>
          <div className={styles.inputShell}>
            <span className={styles.inputIcon} aria-hidden="true">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
              </svg>
            </span>
            <input
              id="rv-reg-mobile"
              type="tel"
              autoComplete="tel"
              className={styles.inputField}
              placeholder="+91 98765 43210"
              value={f.mobile}
              onChange={set("mobile")}
            />
          </div>
        </div>

        <div className={`${styles.fieldGroup} ${styles.stagger3}`}>
          <label htmlFor="rv-reg-password" className={styles.fieldLabel}>
            Password (min 8 characters) *
          </label>
          <div className={styles.inputShell}>
            <span className={styles.inputIcon} aria-hidden="true">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <rect x="4" y="11" width="16" height="10" rx="2.5" />
                <path d="M8 11V7a4 4 0 0 1 8 0v4" />
              </svg>
            </span>
            <input
              id="rv-reg-password"
              type={showPassword ? "text" : "password"}
              required
              minLength={8}
              autoComplete="new-password"
              className={`${styles.inputField} ${styles.inputPassword}`}
              placeholder="Create a strong password"
              value={f.password}
              onChange={set("password")}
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

        <button
          type="submit"
          className={`${styles.submitBtn} ${styles.stagger4}`}
          disabled={busy}
        >
          {busy ? (
            <span className={styles.loadingRow}>
              <span className={styles.spinner} aria-hidden="true" />
              <span>CREATING ACCOUNT...</span>
            </span>
          ) : (
            <span>SIGN UP</span>
          )}
        </button>
      </form>

      <p className={`${styles.footerText} ${styles.stagger4}`}>
        Already registered?{" "}
        <Link to="/login" className={styles.switchRouteLink}>
          Back to Login
        </Link>
      </p>
    </>
  );
}
