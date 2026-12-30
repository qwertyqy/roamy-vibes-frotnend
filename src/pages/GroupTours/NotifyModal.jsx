import { useState } from "react";
import { createNotifyRequest } from "../../services/departure.service";
import styles from "./GroupTours.module.css";

export default function NotifyModal({ t, prefillMonth, prefillDestinationId, destinations = [], onClose, onSuccess }) {
  const [formData, setFormData] = useState({
    destination_id: prefillDestinationId || (destinations[0]?.id ? String(destinations[0].id) : ""),
    month: prefillMonth || "",
    mobile: "",
    email: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.mobile || !formData.email) {
      setError("Please fill in your mobile and email");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await createNotifyRequest({
        destination_id: formData.destination_id ? Number(formData.destination_id) : 1,
        month: formData.month || null,
        mobile: formData.mobile,
        email: formData.email,
      });
      setSuccess(true);
      if (onSuccess) onSuccess();
    } catch (err) {
      setError(err?.response?.data?.error?.message || err?.message || "Failed to submit notify request");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.modalBox} onClick={(e) => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <h3 className={styles.modalTitle}>{t.modals.notifyTitle}</h3>
          <button className={styles.modalClose} onClick={onClose} aria-label={t.modals.close}>×</button>
        </div>

        {success ? (
          <div style={{ textAlign: "center", padding: "24px 0" }}>
            <div style={{ fontSize: "2.5rem", marginBottom: 12 }}>🔔</div>
            <h4 style={{ fontSize: "1.15rem", marginBottom: 8 }}>{t.modals.successNotify}</h4>
            <p style={{ fontSize: "0.9rem", color: "var(--muted)", marginBottom: 20 }}>
              We'll send an alert to {formData.email} and SMS/WhatsApp to {formData.mobile}.
            </p>
            <button className={styles.btnPrimary} onClick={onClose}>{t.modals.close}</button>
          </div>
        ) : (
          <form className={styles.modalForm} onSubmit={handleSubmit}>
            <p style={{ fontSize: "0.875rem", color: "var(--muted)", margin: 0 }}>
              {t.modals.notifySub}
            </p>

            {error && (
              <div style={{ padding: "8px 12px", background: "#fef2f2", color: "#dc2626", borderRadius: 6, fontSize: "0.85rem" }}>
                {error}
              </div>
            )}

            {destinations.length > 0 && (
              <div className={styles.formField}>
                <label className={styles.formLabel}>{t.destination}</label>
                <select
                  className={styles.formSelect}
                  value={formData.destination_id}
                  onChange={(e) => setFormData({ ...formData, destination_id: e.target.value })}
                >
                  {destinations.map((d) => (
                    <option key={d.id || d.slug} value={d.id || 1}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className={styles.formField}>
              <label className={styles.formLabel}>{t.month}</label>
              <input
                className={styles.formInput}
                type="month"
                value={formData.month}
                onChange={(e) => setFormData({ ...formData, month: e.target.value })}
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
