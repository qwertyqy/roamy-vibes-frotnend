import { useState } from "react";
import { createGroupRequest } from "../../services/departure.service";
import styles from "./GroupTours.module.css";

export default function GroupRequestModal({ t, prefillDestination = "", onClose, onSuccess }) {
  const [formData, setFormData] = useState({
    name: "",
    mobile: "",
    destination: prefillDestination || "",
    people: 4,
    preferred_dates: "",
    notes: "",
    consent: true,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.mobile || !formData.destination) {
      setError("Please fill in your name, mobile, and preferred destination");
      return;
    }
    if (!formData.consent) {
      setError("Please check the consent box to proceed");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await createGroupRequest({
        name: formData.name,
        mobile: formData.mobile,
        destination: formData.destination,
        people: Number(formData.people) || 2,
        preferred_dates: formData.preferred_dates || null,
        notes: formData.notes || null,
      });
      setSuccess(true);
      if (onSuccess) onSuccess();
    } catch (err) {
      setError(err?.response?.data?.error?.message || err?.message || "Failed to submit group tour request");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.modalBox} onClick={(e) => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <h3 className={styles.modalTitle}>{t.modals.groupTitle}</h3>
          <button className={styles.modalClose} onClick={onClose} aria-label={t.modals.close}>×</button>
        </div>

        {success ? (
          <div style={{ textAlign: "center", padding: "24px 0" }}>
            <div style={{ fontSize: "2.5rem", marginBottom: 12 }}>✨</div>
            <h4 style={{ fontSize: "1.15rem", marginBottom: 8 }}>{t.modals.successGroup}</h4>
            <p style={{ fontSize: "0.9rem", color: "var(--muted)", marginBottom: 20 }}>
              Our tour curator will call you on {formData.mobile} to design your custom itinerary.
            </p>
            <button className={styles.btnPrimary} onClick={onClose}>{t.modals.close}</button>
          </div>
        ) : (
          <form className={styles.modalForm} onSubmit={handleSubmit}>
            <p style={{ fontSize: "0.875rem", color: "var(--muted)", margin: 0 }}>
              {t.modals.groupSub}
            </p>

            {error && (
              <div style={{ padding: "8px 12px", background: "#fef2f2", color: "#dc2626", borderRadius: 6, fontSize: "0.85rem" }}>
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
              <label className={styles.formLabel}>{t.destination} *</label>
              <input
                className={styles.formInput}
                required
                value={formData.destination}
                onChange={(e) => setFormData({ ...formData, destination: e.target.value })}
                placeholder="e.g. Ladakh, Kashmir, Kerala, Bali"
              />
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <div className={styles.formField}>
                <label className={styles.formLabel}>{t.modals.people} *</label>
                <input
                  className={styles.formInput}
                  type="number"
                  min="2"
                  max="100"
                  value={formData.people}
                  onChange={(e) => setFormData({ ...formData, people: e.target.value })}
                />
              </div>

              <div className={styles.formField}>
                <label className={styles.formLabel}>{t.modals.preferredDates}</label>
                <input
                  className={styles.formInput}
                  type="text"
                  placeholder="e.g. Mid Oct 2026"
                  value={formData.preferred_dates}
                  onChange={(e) => setFormData({ ...formData, preferred_dates: e.target.value })}
                />
              </div>
            </div>

            <div className={styles.formField}>
              <label className={styles.formLabel}>{t.modals.notes}</label>
              <textarea
                className={styles.formTextarea}
                rows={3}
                placeholder="Any special interests, hotel category, or age group requirements..."
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              />
            </div>

            <label style={{ display: "flex", alignItems: "flex-start", gap: 8, fontSize: "0.8rem", color: "var(--muted)", cursor: "pointer" }}>
              <input
                type="checkbox"
                checked={formData.consent}
                onChange={(e) => setFormData({ ...formData, consent: e.target.checked })}
                style={{ marginTop: 2 }}
              />
              <span>{t.modals.consent}</span>
            </label>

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
