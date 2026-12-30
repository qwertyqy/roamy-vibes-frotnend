import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { errorMessage } from "../../services/api";
import { requestPasswordReset } from "../../services/passwordReset.service";
import styles from "../../layouts/AuthLayout.module.css";
import flowStyles from "./ForgotPassword.module.css";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ForgotPassword() {
  const location = useLocation();
  const nav = useNavigate();

  const initialEmail =
    typeof location.state?.email === "string" ? location.state.email.trim().toLowerCase() : "";
  const hasValidInitialEmail = EMAIL_RE.test(initialEmail);

  const [email, setEmail] = useState(() => initialEmail);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [busy, setBusy] = useState(() => hasValidInitialEmail);

  const triggeredKeyRef = useRef(null);
  const mountedRef = useRef(true);
  const redirectTimerRef = useRef(null);

  useEffect(() => {
    document.title = "Forgot Password | Roamy Vibes";
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (redirectTimerRef.current) {
        clearTimeout(redirectTimerRef.current);
      }
    };
  }, []);

  const triggerOtpRequest = useCallback(
    async (targetEmail) => {
      const normalized = targetEmail.trim().toLowerCase();
      if (!EMAIL_RE.test(normalized)) {
        setError("Please enter a valid registered email address.");
        return;
      }

      setBusy(true);
      setError("");
      setSuccessMessage("");
      try {
        const data = await requestPasswordReset(normalized);
        const deliverySuccess = "Verification code sent to your registered email.";
        if (mountedRef.current) {
          setSuccessMessage(deliverySuccess);
          setBusy(false);
        }
        redirectTimerRef.current = setTimeout(() => {
          nav("/forgot-password/verify", {
            state: {
              email: normalized,
              expiresInSeconds: data?.expires_in_seconds || 300,
              resendCooldownSeconds: data?.resend_cooldown_seconds || 60,
              notice: deliverySuccess,
            },
          });
        }, 800);
      } catch (ex) {
        if (mountedRef.current) {
          setError(errorMessage(ex));
          setBusy(false);
        }
      }
    },
    [nav]
  );

  useEffect(() => {
    const navKey = location.key || initialEmail;
    if (!hasValidInitialEmail || triggeredKeyRef.current === navKey) {
      return;
    }
    triggeredKeyRef.current = navKey;
    triggerOtpRequest(initialEmail);
  }, [hasValidInitialEmail, initialEmail, location.key, triggerOtpRequest]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (busy || successMessage) return;
    await triggerOtpRequest(email);
  };

  return (
    <>
      <h1 className={`${styles.heading} ${styles.stagger1}`}>Forgot Your Password?</h1>
      <p className={`${styles.subtitle} ${styles.stagger1}`}>
        Enter your registered email address to receive a verification code.
      </p>

      {successMessage && (
        <div className={flowStyles.alertSuccess} role="status">
          {successMessage}
        </div>
      )}

      {error && (
        <div className={styles.alertError} role="alert">
          {error}
        </div>
      )}

      <form className={styles.form} onSubmit={handleSubmit}>
        <div className={`${styles.fieldGroup} ${styles.stagger2}`}>
          <label htmlFor="rv-forgot-email" className={styles.fieldLabel}>
            Registered Email
          </label>
          <div className={styles.inputShell}>
            <span className={styles.inputIcon} aria-hidden="true">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <rect x="3" y="5" width="18" height="14" rx="2.5" />
                <path d="m3 7 9 6 9-6" />
              </svg>
            </span>
            <input
              id="rv-forgot-email"
              type="email"
              required
              autoFocus={!hasValidInitialEmail}
              autoComplete="email"
              disabled={busy || Boolean(successMessage)}
              className={styles.inputField}
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
        </div>

        <button
          type="submit"
          className={`${styles.submitBtn} ${styles.stagger3}`}
          disabled={busy || Boolean(successMessage)}
        >
          {busy ? (
            <span className={styles.loadingRow}>
              <span className={styles.spinner} aria-hidden="true" />
              <span>SENDING CODE...</span>
            </span>
          ) : (
            <span>Send Verification Code</span>
          )}
        </button>
      </form>

      <p className={`${styles.footerText} ${styles.stagger4}`}>
        Remembered your password?{" "}
        <Link to="/login" className={styles.switchRouteLink}>
          Back to Login
        </Link>
      </p>
    </>
  );
}
