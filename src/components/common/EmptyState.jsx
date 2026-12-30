import React from "react";

export default function EmptyState({
  title = "Nothing here yet",
  message,
  action,
  icon,
}) {
  return (
    <div
      className="card card-body"
      style={{
        textAlign: "center",
        padding: "48px 24px",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <div
        style={{
          width: 56,
          height: 56,
          borderRadius: "50%",
          backgroundColor: "var(--surface-alt)",
          border: "1px solid var(--border)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          marginBottom: 16,
          color: "var(--primary)",
        }}
      >
        {icon || (
          <svg
            width="26"
            height="26"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="12" r="10" />
            <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" />
          </svg>
        )}
      </div>
      <h3 style={{ margin: "0 0 6px", fontSize: "1.2rem", color: "var(--text)" }}>
        {title}
      </h3>
      {message && (
        <p className="muted" style={{ margin: "0 0 16px", maxWidth: 400, fontSize: "14px" }}>
          {message}
        </p>
      )}
      {action && <div style={{ marginTop: message ? 0 : 12 }}>{action}</div>}
    </div>
  );
}
