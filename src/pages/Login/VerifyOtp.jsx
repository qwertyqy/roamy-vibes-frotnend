import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { errorMessage } from "../../services/api";
import { resendResetOtp, verifyResetOtp } from "../../services/passwordReset.service";
import styles from "../../layouts/AuthLayout.module.css";
import flowStyles from "./ForgotPassword.module.css";

function maskEmail(email) {
  const [local = "", domain = ""] = String(email || "").split("@");
  if (!domain) return email;
  if (local.length <= 2) return `${local[0] || "*"}***@${domain}`;
  return `${local.slice(0, 2)}${"*".repeat(Math.min(5, Math.max(3, local.length - 2)))}@${domain}`;
}

function formatSeconds(totalSeconds) {
  const safe = Math.max(0, totalSeconds);
  const mins = String(Math.floor(safe / 60)).padStart(2, "0");
  const secs = String(safe % 60).padStart(2, "0");
  return `${mins}:${secs}`;
}

export default function VerifyOtp() {
  const location = useLocation();
  const nav = useNavigate();
  const state = location.state || {};
  const email = state.email;

  const initialExpiry = state.expiresInSeconds || 300;
  const initialCooldown = state.resendCooldownSeconds || 60;

  const [digits, setDigits] = useState(["", "", "", "", "", ""]);
  const [expiryLeft, setExpiryLeft] = useState(initialExpiry);
  const [cooldownLeft, setCooldownLeft] = useState(initialCooldown);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(state.notice || "");
  const [busy, setBusy] = useState(false);
  const [resending, setResending] = useState(false);

  const inputRefs = useRef([]);

  useEffect(() => {
    document.title = "Verify Email OTP | Roamy Vibes";
  }, []);

  useEffect(() => {
    if (!email) return;
    inputRefs.current[0]?.focus();
  }, [email]);

  useEffect(() => {
    if (!email || expiryLeft <= 0) return;
    const timer = setInterval(() => {
      setExpiryLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [email, expiryLeft]);

  useEffect(() => {
    if (!email || cooldownLeft <= 0) return;
    const timer = setInterval(() => {
      setCooldownLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [email, cooldownLeft]);

  if (!email) {
    return <Navigate to="/forgot-password" replace />;
  }

  const handleDigitChange = (index, rawValue) => {
    const cleaned = rawValue.replace(/\D/g, "");
    if (!cleaned) {
      setDigits((prev) => {
        const next = [...prev];
        next[index] = "";
        return next;
      });
      return;
    }

    if (cleaned.length > 1) {
      const nextDigits = [...digits];
      for (let i = 0; i < cleaned.length && index + i < 6; i += 1) {
        nextDigits[index + i] = cleaned[i];
      }
      setDigits(nextDigits);
      const focusIdx = Math.min(5, index + cleaned.length);
      inputRefs.current[focusIdx]?.focus();
      return;
    }

    setDigits((prev) => {
      const next = [...prev];
      next[index] = cleaned;
      return next;
    });
    if (index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      e.preventDefault();
      setDigits((prev) => {
        const next = [...prev];
        next[index - 1] = "";
        return next;
      });
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowLeft" && index > 0) {
      e.preventDefault();
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < 5) {
      e.preventDefault();
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    const pasted = (e.clipboardData?.getData("text") || "").replace(/\D/g, "").slice(0, 6);
    if (!pasted) return;
    e.preventDefault();
    const next = ["", "", "", "", "", ""];
    for (let i = 0; i < pasted.length; i += 1) {
      next[i] = pasted[i];
    }
    setDigits(next);
    const targetIdx = Math.min(5, pasted.length === 6 ? 5 : pasted.length);
    inputRefs.current[targetIdx]?.focus();
  };

  const otpCode = digits.join("");

  const handleVerify = async (e) => {
    e.preventDefault();
    if (busy || resending) return;

    if (expiryLeft <= 0) {
      setError("Your verification code has expired. Please request a new code.");
      return;
    }
    if (!/^\d{6}$/.test(otpCode)) {
      setError("Please enter all 6 digits of your verification code.");
      return;
    }

    setBusy(true);
    setError("");
    setNotice("");
    try {
      const data = await verifyResetOtp({ email, otp: otpCode });
      nav("/forgot-password/reset", {
        replace: true,
        state: {
          email,
          resetToken: data.reset_token,
          expiresInSeconds: data.expires_in_seconds || 900,
        },
      });
    } catch (ex) {
      setError(errorMessage(ex));
    } finally {
      setBusy(false);
    }
  };

  const handleResend = async () => {
    if (resending || busy || cooldownLeft > 0) return;
    setResending(true);
    setError("");
    setNotice("");
    try {
      const data = await resendResetOtp(email);
      setDigits(["", "", "", "", "", ""]);
      setExpiryLeft(data?.expires_in_seconds || 300);
      setCooldownLeft(data?.resend_cooldown_seconds || 60);
      setNotice("Verification code sent to your registered email.");
      inputRefs.current[0]?.focus();
    } catch (ex) {
      setError(errorMessage(ex));
    } finally {
      setResending(false);
    }
  };

  return (
    <>
      <h1 className={`${styles.heading} ${styles.stagger1}`}>Verify Your Email</h1>
      <p className={`${styles.subtitle} ${styles.stagger1}`}>
        Enter the 6-digit verification code sent to your registered email address.
      </p>

      <div className={`${flowStyles.maskedEmailBadge} ${styles.stagger1}`} aria-label="Registered email">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <rect x="3" y="5" width="18" height="14" rx="2.5" />
          <path d="m3 7 9 6 9-6" />
        </svg>
        <span>{maskEmail(email)}</span>
      </div>

      {notice && (
        <div className={flowStyles.alertSuccess} role="status">
          {notice}
        </div>
      )}

      {error && (
        <div className={styles.alertError} role="alert">
          {error}
        </div>
      )}

      <form className={styles.form} onSubmit={handleVerify}>
        <div className={`${styles.fieldGroup} ${styles.stagger2}`}>
          <span className={styles.fieldLabel}>Verification Code (6 Digits)</span>
          <div className={flowStyles.otpGrid} onPaste={handlePaste}>
            {digits.map((digit, index) => (
              <input
                key={index}
                ref={(el) => {
                  inputRefs.current[index] = el;
                }}
                type="text"
                inputMode="numeric"
                autoComplete={index === 0 ? "one-time-code" : "off"}
                maxLength={6}
                aria-label={`OTP digit ${index + 1}`}
                className={flowStyles.otpInput}
                value={digit}
                onChange={(e) => handleDigitChange(index, e.target.value)}
                onKeyDown={(e) => handleKeyDown(index, e)}
              />
            ))}
          </div>

          <div className={flowStyles.timerMetaRow}>
            <span
              className={`${flowStyles.expiryBadge} ${
                expiryLeft <= 0 ? flowStyles.expiryBadgeExpired : ""
              }`}
            >
              {expiryLeft > 0
                ? `Expires in ${formatSeconds(expiryLeft)}`
                : "Code expired — request a new one"}
            </span>

            <button
              type="button"
              className={flowStyles.resendBtn}
              onClick={handleResend}
              disabled={resending || cooldownLeft > 0}
            >
              {resending
                ? "Sending..."
                : cooldownLeft > 0
                ? `Resend OTP in ${cooldownLeft}s`
                : "Resend OTP"}
            </button>
          </div>
        </div>

        <button
          type="submit"
          className={`${styles.submitBtn} ${styles.stagger3}`}
          disabled={busy || otpCode.length !== 6 || expiryLeft <= 0}
        >
          {busy ? (
            <span className={styles.loadingRow}>
              <span className={styles.spinner} aria-hidden="true" />
              <span>VERIFYING OTP...</span>
            </span>
          ) : (
            <span>Verify OTP</span>
          )}
        </button>
      </form>

      <p className={`${styles.footerText} ${styles.stagger4}`}>
        Wrong email address?{" "}
        <Link to="/forgot-password" className={styles.switchRouteLink}>
          Back
        </Link>
      </p>
    </>
  );
}
