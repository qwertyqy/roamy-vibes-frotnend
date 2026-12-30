import { useState } from "react";
import { joinWaitlist } from "../../services/departure.service";
import styles from "./GroupTours.module.css";

export default function WaitlistModal({ departure, t, onClose, onSuccess }) {
  const [formData, setFormData] = useState({
    name: "",
    mobile: "",
    email: "",
    seats: 1,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.mobile || !formData.email) {
      setError("Please fill in all required fields");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await joinWaitlist(departure.id, {
        name: formData.name,
        mobile: formData.mobile,
        email: formData.email,
        seats: Number(formData.seats) || 1,
      });
      setSuccess(true);
      if (onSuccess) onSuccess();
    } catch (err) {
      setError(err?.response?.data?.error?.message || err?.message || "Failed to join waitlist");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.modalBox} onClick={(e) => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <div>
            <h3 className={styles.modalTitle}>{t.modals.waitlistTitle}</h3>
            <p style={{ fontSize: "0.85rem", color: "var(--muted)", margin: "4px 0 0" }}>
              {departure?.package?.title} ({departure?.start_date})
            </p>
          </div>
          <button className={styles.modalClose} onClick={onClose} aria-label={t.modals.close}>×</button>
        </div>

        {success ? (
          <div style={{ textAlign: "center", padding: "24px 0" }}>
            <div style={{ fontSize: "2.5rem", marginBottom: 12 }}>🎉</div>
            <h4 style={{ fontSize: "1.15rem", marginBottom: 8 }}>{t.modals.successWaitlist}</h4>
            <p style={{ fontSize: "0.9rem", color: "var(--muted)", marginBottom: 20 }}>
              We will contact you on {formData.mobile} as soon as a slot opens up.
            </p>
            <button className={styles.btnPrimary} onClick={onClose}>{t.modals.close}</button>
          </div>
        ) : (
          <form className={styles.modalForm} onSubmit={handleSubmit}>
            <p style={{ fontSize: "0.875rem", color: "var(--muted)", margin: 0 }}>
              {t.modals.waitlistSub}
            </p>

            {error && (
              <div style={{ padding: "10px 12px", background: "rgba(239, 68, 68, 0.12)", border: "1px solid rgba(239, 68, 68, 0.3)", color: "#ef4444", borderRadius: 8, fontSize: "0.85rem" }}>
                {error}
              </div>
            )}

            <div className={styles.formField}>
              <label className={styles.formLabel}>{t.modals.name} *</label>
              <input
                className={styles.formInput}
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g. John Doe"
              />
            </div>

            <div className={styles.formField}>
              <label className={styles.formLabel}>{t.modals.mobile} *</label>
              <input
                className={styles.formInput}
                required
                type="tel"
                value={formData.mobile}
                onChange={(e) => setFormData({ ...formData, mobile: e.target.value })}
                placeholder="e.g. 9876543210"
              />
            </div>

            <div className={styles.formField}>
              <label className={styles.formLabel}>{t.modals.email} *</label>
              <input
                className={styles.formInput}
                required
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="e.g. name@example.com"
              />
            </div>

            <div className={styles.formField}>
              <label className={styles.formLabel}>{t.modals.people} *</label>
              <input
                className={styles.formInput}
                type="number"
                min="1"
                max="20"
                value={formData.seats}
                onChange={(e) => setFormData({ ...formData, seats: e.target.value })}
              />
            </div>

            <div style={{ display: "flex", gap: 12, marginTop: 8 }}>
              <button type="button" className={styles.btnOutline} style={{ flex: 1 }} onClick={onClose}>
                {t.modals.close}
              </button>
              <button type="submit" className={styles.btnPrimary} style={{ flex: 2 }} disabled={loading}>
                {loading ? t.modals.submitting : t.modals.submit}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
