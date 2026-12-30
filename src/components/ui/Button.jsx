import React from "react";
import { classNames } from "../../utils/helper";

export default function Button({
  variant = "primary",
  size,
  loading = false,
  disabled,
  children,
  className,
  type,
  ...rest
}) {
  return (
    <button
      type={type}
      className={classNames("btn", variant, size, className, loading && "loading")}
      disabled={disabled || loading}
      {...rest}
    >
      {loading ? (
        <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
          <svg
            style={{
              animation: "btn-spin 0.8s linear infinite",
              width: size === "sm" ? 14 : 16,
              height: size === "sm" ? 14 : 16,
            }}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
          >
            <circle cx="12" cy="12" r="10" strokeOpacity="0.25" />
            <path d="M12 2a10 10 0 0 1 10 10" />
          </svg>
          <style>{`
            @keyframes btn-spin {
              from { transform: rotate(0deg); }
              to { transform: rotate(360deg); }
            }
          `}</style>
          <span>Please wait...</span>
        </span>
      ) : (
        children
      )}
    </button>
  );
}
