import { useEffect, useMemo, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { errorMessage } from "../../services/api";
import { resetPasswordWithToken } from "../../services/passwordReset.service";
import styles from "../../layouts/AuthLayout.module.css";
import flowStyles from "./ForgotPassword.module.css";

function evaluatePassword(password, confirmPassword) {
  const checks = [
    { key: "length", label: "8+ characters", met: password.length >= 8 },
    { key: "upper", label: "1 uppercase letter", met: /[A-Z]/.test(password) },
    { key: "lower", label: "1 lowercase letter", met: /[a-z]/.test(password) },
    { key: "number", label: "1 number", met: /[0-9]/.test(password) },
    { key: "special", label: "1 special character", met: /[^A-Za-z0-9]/.test(password) },
    {
      key: "match",
      label: "Passwords match",
      met: Boolean(password) && password === confirmPassword,
    },
  ];
  const policyScore = checks.slice(0, 5).filter((c) => c.met).length;
  let strengthLabel = "Too weak";
  let strengthColor = "#ef4444";
  if (policyScore === 5) {
    strengthLabel = password.length >= 12 ? "Strong" : "Good";
    strengthColor = "#10b981";
  } else if (policyScore >= 3) {
    strengthLabel = "Fair";
    strengthColor = "#f59e0b";
  }
  return {
    checks,
    policyScore,
    percent: (policyScore / 5) * 100,
    strengthLabel,
    strengthColor,
    allValid: checks.every((c) => c.met),
  };
}

export default function ResetPassword() {
  const location = useLocation();
  const nav = useNavigate();
  const state = location.state || {};
  const email = state.email;
  const resetToken = state.resetToken;

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    document.title = "Reset Password | Roamy Vibes";
  }, []);

  const evaluation = useMemo(
    () => evaluatePassword(newPassword, confirmPassword),
    [newPassword, confirmPassword]
  );

  if (!email || !resetToken) {
    return <Navigate to="/forgot-password" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (busy) return;

    if (!evaluation.allValid) {
      setError("Please satisfy all password requirements and confirm your new password.");
      return;
    }

    setBusy(true);
    setError("");
    try {
      await resetPasswordWithToken({
        email,
        reset_token: resetToken,
        new_password: newPassword,
        confirm_password: confirmPassword,
      });
      nav("/forgot-password/success", {
        replace: true,
        state: { completed: true },
      });
    } catch (ex) {
      setError(errorMessage(ex));
    } finally {
      setBusy(false);
    }
  };

  const renderEyeIcon = (visible) =>
    visible ? (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <path d="M17.94 17.94A10.94 10.94 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
        <line x1="1" y1="1" x2="23" y2="23" />
      </svg>
    ) : (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
        <circle cx="12" cy="12" r="3" />
      </svg>
    );

  return (
    <>
      <h1 className={`${styles.heading} ${styles.stagger1}`}>Create New Password</h1>
      <p className={`${styles.subtitle} ${styles.stagger1}`}>
        Choose a strong new password for your Roamy Vibes account.
      </p>

      {error && (
        <div className={styles.alertError} role="alert">
          {error}
        </div>
      )}

      <form className={styles.form} onSubmit={handleSubmit}>
        <div className={`${styles.fieldGroup} ${styles.stagger2}`}>
          <label htmlFor="rv-reset-new-password" className={styles.fieldLabel}>
            New Password
          </label>
          <div className={styles.inputShell}>
            <span className={styles.inputIcon} aria-hidden="true">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <rect x="4" y="11" width="16" height="10" rx="2.5" />
                <path d="M8 11V7a4 4 0 0 1 8 0v4" />
              </svg>
            </span>
            <input
              id="rv-reset-new-password"
              type={showNew ? "text" : "password"}
              required
              autoFocus
              autoComplete="new-password"
              className={`${styles.inputField} ${styles.inputPassword}`}
              placeholder="Enter new password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
            <button
              type="button"
              className={styles.eyeToggleBtn}
              onClick={() => setShowNew((prev) => !prev)}
              aria-label={showNew ? "Hide new password" : "Show new password"}
              aria-pressed={showNew}
            >
              {renderEyeIcon(showNew)}
            </button>
          </div>
        </div>

        <div className={`${styles.fieldGroup} ${styles.stagger2}`}>
          <label htmlFor="rv-reset-confirm-password" className={styles.fieldLabel}>
            Confirm New Password
          </label>
          <div className={styles.inputShell}>
            <span className={styles.inputIcon} aria-hidden="true">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <rect x="4" y="11" width="16" height="10" rx="2.5" />
                <path d="M8 11V7a4 4 0 0 1 8 0v4" />
              </svg>
            </span>
            <input
              id="rv-reset-confirm-password"
              type={showConfirm ? "text" : "password"}
              required
              autoComplete="new-password"
              className={`${styles.inputField} ${styles.inputPassword}`}
              placeholder="Confirm new password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
            <button
              type="button"
              className={styles.eyeToggleBtn}
              onClick={() => setShowConfirm((prev) => !prev)}
              aria-label={showConfirm ? "Hide confirm password" : "Show confirm password"}
              aria-pressed={showConfirm}
            >
              {renderEyeIcon(showConfirm)}
            </button>
          </div>
        </div>

        <div className={`${flowStyles.strengthBox} ${styles.stagger3}`}>
          <div className={flowStyles.strengthHeader}>
            <span>Password Strength</span>
            <span style={{ color: evaluation.strengthColor }}>{evaluation.strengthLabel}</span>
          </div>
          <div className={flowStyles.strengthTrack}>
            <div
              className={flowStyles.strengthFill}
              style={{
                width: `${evaluation.percent}%`,
                backgroundColor: evaluation.strengthColor,
              }}
            />
          </div>
          <ul className={flowStyles.rulesGrid}>
            {evaluation.checks.map((item) => (
              <li
                key={item.key}
                className={`${flowStyles.ruleItem} ${item.met ? flowStyles.ruleItemMet : ""}`}
              >
                <span aria-hidden="true">{item.met ? "✓" : "•"}</span>
                <span>{item.label}</span>
              </li>
            ))}
          </ul>
        </div>

        <button
          type="submit"
          className={`${styles.submitBtn} ${styles.stagger4}`}
          disabled={busy}
        >
          {busy ? (
            <span className={styles.loadingRow}>
              <span className={styles.spinner} aria-hidden="true" />
              <span>RESETTING PASSWORD...</span>
            </span>
          ) : (
            <span>Reset Password</span>
          )}
        </button>
      </form>

      <p className={`${styles.footerText} ${styles.stagger4}`}>
        Need to start over?{" "}
        <Link to="/forgot-password" className={styles.switchRouteLink}>
          Back to Forgot Password
        </Link>
      </p>
    </>
  );
}
