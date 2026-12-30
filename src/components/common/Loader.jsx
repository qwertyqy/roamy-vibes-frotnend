import React from "react";

export default function Loader({ text = "Loading..." }) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "36px 20px",
        gap: "14px",
      }}
      role="status"
      aria-live="polite"
    >
      <div
        style={{
          width: 38,
          height: 38,
          borderRadius: "50%",
          border: "3px solid var(--border-subtle)",
          borderTopColor: "var(--primary)",
          animation: "loader-spin 0.8s cubic-bezier(0.4, 0, 0.2, 1) infinite",
        }}
      />
      <style>{`
        @keyframes loader-spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
      {text && (
        <p
          className="muted"
          style={{
            margin: 0,
            fontSize: "14px",
            fontWeight: 500,
            letterSpacing: "0.01em",
          }}
        >
          {text}
        </p>
      )}
    </div>
  );
}
