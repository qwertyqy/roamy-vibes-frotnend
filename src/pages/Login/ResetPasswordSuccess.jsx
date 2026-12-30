import { useEffect } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import styles from "../../layouts/AuthLayout.module.css";
import flowStyles from "./ForgotPassword.module.css";

export default function ResetPasswordSuccess() {
  const location = useLocation();
  const completed = location.state?.completed;

  useEffect(() => {
    document.title = "Password Reset Successful | Roamy Vibes";
  }, []);

  if (!completed) {
    return <Navigate to="/login" replace />;
  }

  return (
    <>
      <div className={`${flowStyles.successIconWrap} ${styles.stagger1}`} aria-hidden="true">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
          <polyline points="20 6 9 17 4 12" />
        </svg>
      </div>

      <h1 className={`${styles.heading} ${styles.stagger1}`}>Password Reset Successful!</h1>
      <p className={`${styles.subtitle} ${styles.stagger2}`}>
        Your password has been updated successfully. You can now log in using your new password.
      </p>

      <Link
        to="/login"
        className={`${styles.submitBtn} ${flowStyles.actionLinkBtn} ${styles.stagger3}`}
      >
        Back to Login
      </Link>
    </>
  );
}
