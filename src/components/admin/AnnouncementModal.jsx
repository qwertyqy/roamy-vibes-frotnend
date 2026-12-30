import React, { useState } from "react";
import api from "../../services/api";

export default function AnnouncementModal({ departure, onClose, onSuccess }) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!message.trim()) return;

    setBusy(true);
    setError("");

    try {
      const res = await api.post(`/admin/departures/${departure.id}/announcement`, {
        message: message.trim(),
      });
      setResult(res.data);
      if (onSuccess) onSuccess();
    } catch (err) {
      setError(err?.response?.data?.detail || err?.message || "Failed to send announcement");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(0,0,0,0.6)",
        backdropFilter: "blur(4px)",
        zIndex: 1100,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        style={{
          background: "var(--surface, #ffffff)",
          color: "var(--text, #111827)",
          borderRadius: 16,
          maxWidth: 500,
          width: "100%",
          padding: 24,
          boxShadow: "0 20px 25px -5px rgba(0,0,0,0.1)",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: "1.2rem" }}>📢 Broadcast Announcement</h3>
            <p className="muted" style={{ margin: "4px 0 0", fontSize: "0.85rem" }}>
              To all confirmed passengers for {departure?.package?.title || "Tour"} ({departure?.start_date})
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{ background: "none", border: "none", fontSize: "1.25rem", cursor: "pointer", color: "#9ca3af" }}
          >
            ✕
          </button>
        </div>

        {error && (
          <div style={{ background: "#fee2e2", color: "#991b1b", padding: "10px 14px", borderRadius: 8, fontSize: "0.85rem", marginBottom: 16 }}>
            {error}
          </div>
        )}

        {result ? (
          <div style={{ textAlign: "center", padding: "16px 0" }}>
            <div style={{ fontSize: "2.5rem", marginBottom: 8 }}>✅</div>
            <h4 style={{ margin: 0, fontSize: "1.1rem" }}>Announcement Dispatched!</h4>
            <p className="muted" style={{ fontSize: "0.9rem", margin: "6px 0 20px" }}>
              Successfully delivered message to {result.dispatched_count} passenger(s) via WhatsApp adapter.
            </p>
            <button
              type="button"
              className="btn primary"
              style={{ padding: "8px 20px", background: "#0d9488", color: "#fff", border: "none", borderRadius: 8, cursor: "pointer" }}
              onClick={onClose}
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div style={{ marginBottom: 16 }}>
              <label style={{ display: "block", fontSize: "0.85rem", fontWeight: 600, marginBottom: 6 }}>
                Announcement Message
              </label>
              <textarea
                required
                rows={4}
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  borderRadius: 8,
                  border: "1px solid var(--border, #d1d5db)",
                  fontFamily: "inherit",
                  fontSize: "0.9rem",
                  boxSizing: "border-box",
                }}
                placeholder="e.g. Please note: Departure meeting point has been shifted to Gate 3 at 06:30 AM."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
              />
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
              <button
                type="button"
                style={{
                  padding: "8px 16px",
                  background: "transparent",
                  border: "1px solid var(--border, #d1d5db)",
                  borderRadius: 8,
                  cursor: "pointer",
                }}
                onClick={onClose}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy || !message.trim()}
                style={{
                  padding: "8px 18px",
                  background: "#0d9488",
                  color: "#fff",
                  border: "none",
                  borderRadius: 8,
                  fontWeight: 600,
                  cursor: "pointer",
                  opacity: busy || !message.trim() ? 0.6 : 1,
                }}
              >
                {busy ? "Sending..." : "Send Announcement →"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
