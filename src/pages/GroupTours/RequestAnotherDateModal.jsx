import { useEffect, useState } from "react";
import { createGroupRequest } from "../../services/departure.service";
import { WHATSAPP_NUMBER } from "../../config/api";
import { whatsappLink } from "../../utils/helper";
import styles from "./RequestAnotherDateModal.module.css";

const TRAVELLER_QUICK_COUNTS = [
  { label: "2", value: 2 },
  { label: "4", value: 4 },
  { label: "6", value: 6 },
  { label: "10+", value: 10 },
];

export default function RequestAnotherDateModal({ departure, onClose }) {
  const pkg = departure?.package || {};
  const tourName = pkg.title || "Group Tour";
  const destination = pkg.destination || "";
  const days = pkg.days || 1;
  const nights = pkg.nights ?? (days > 1 ? days - 1 : 0);
  const durationLabel = `${days} Days / ${nights} Nights`;

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [preferredDate, setPreferredDate] = useState("");
  const [travellers, setTravellers] = useState(2);
  const [notes, setNotes] = useState("");

  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose]);

  const validate = () => {
    const errs = {};
    if (!fullName.trim() || fullName.trim().length < 2) {
      errs.fullName = "Please enter your full name (at least 2 characters).";
    }
    const digits = phone.replace(/\D/g, "");
    if (!/^[6-9]\d{9}$/.test(digits)) {
      errs.phone = "Enter a valid 10-digit Indian mobile number (starting with 6-9).";
    }
    setFieldErrors(errs);
    return { valid: Object.keys(errs).length === 0, digits };
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError("");
    const { valid, digits } = validate();
    if (!valid) return;

    setSubmitting(true);
    try {
      const destValue = destination ? `${tourName} (${destination})` : tourName;
      await createGroupRequest({
        name: fullName.trim(),
        mobile: digits,
        destination: destValue.slice(0, 120),
        people: Math.min(500, Math.max(1, Number(travellers) || 1)),
        preferred_dates: preferredDate.trim() || null,
        notes: notes.trim() || null,
      });
      setSubmitted(true);
    } catch (err) {
      setSubmitError(
        err?.response?.data?.error?.message ||
          err?.response?.data?.detail ||
          err?.message ||
          "Could not submit your request. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappHref = whatsappLink(
    WHATSAPP_NUMBER || "919876543210",
    `Hi Roamy Vibes! I just submitted a request for another date on "${tourName}" (${durationLabel}). Preferred date: ${
      preferredDate.trim() || "Flexible"
    }, Travellers: ${travellers || 1}.`
  );

  return (
    <div
      className={styles.overlay}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="presentation"
    >
      <div
        className={styles.modal}
        role="dialog"
        aria-modal="true"
        aria-labelledby="request-date-modal-title"
      >
        {/* Header */}
        <div className={styles.header}>
          <div className={styles.headerMain}>
            <span className={styles.eyebrow}>Request Another Date</span>
            <h2 id="request-date-modal-title" className={styles.title}>
              {submitted ? "Request Received" : "Custom Departure Request"}
            </h2>
            <div className={styles.tourBadge}>
              <span className={styles.tourBadgeName}>{tourName}</span>
              <span className={styles.tourBadgeDot} aria-hidden="true">•</span>
              <span>{durationLabel}</span>
              {destination && (
                <>
                  <span className={styles.tourBadgeDot} aria-hidden="true">•</span>
                  <span>{destination}</span>
                </>
              )}
            </div>
          </div>

          <button
            type="button"
            className={styles.closeBtn}
            onClick={onClose}
            aria-label="Close modal"
          >
            ✕
          </button>
        </div>

        {/* Body */}
        {submitted ? (
          <div className={styles.successBox}>
            <div className={styles.successIcon} aria-hidden="true">✓</div>
            <p className={styles.successMessage}>
              Thanks! Your request for <strong>{tourName}</strong> has been received. Our team
              will contact you soon.
            </p>

            <div className={styles.successActions}>
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.whatsappBtn}
              >
                <span>Chat on WhatsApp</span>
                <span aria-hidden="true">&rarr;</span>
              </a>
              <button type="button" className={styles.doneBtn} onClick={onClose}>
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className={styles.form} noValidate>
            {submitError && (
              <div className={styles.errorBanner} role="alert">
                {submitError}
              </div>
            )}

            <div className={styles.fieldGroup}>
              <label htmlFor="rad-full-name" className={styles.label}>
                Full Name <span className={styles.required}>*</span>
              </label>
              <input
                id="rad-full-name"
                type="text"
                className={`${styles.input} ${fieldErrors.fullName ? styles.inputError : ""}`}
                placeholder="e.g. Karthik Raman"
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  if (fieldErrors.fullName) setFieldErrors((p) => ({ ...p, fullName: "" }));
                }}
                required
              />
              {fieldErrors.fullName && (
                <span className={styles.fieldError}>{fieldErrors.fullName}</span>
              )}
            </div>

            <div className={styles.fieldGroup}>
              <label htmlFor="rad-phone" className={styles.label}>
                Phone Number <span className={styles.required}>*</span>
              </label>
              <input
                id="rad-phone"
                type="tel"
                inputMode="numeric"
                maxLength={14}
                className={`${styles.input} ${fieldErrors.phone ? styles.inputError : ""}`}
                placeholder="10-digit mobile number (e.g. 9876543210)"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  if (fieldErrors.phone) setFieldErrors((p) => ({ ...p, phone: "" }));
                }}
                required
              />
              {fieldErrors.phone && (
                <span className={styles.fieldError}>{fieldErrors.phone}</span>
              )}
            </div>

            <div className={styles.twoColRow}>
              <div className={styles.fieldGroup}>
                <label htmlFor="rad-pref-date" className={styles.label}>
                  Preferred Date / Month
                </label>
                <input
                  id="rad-pref-date"
                  type="text"
                  className={styles.input}
                  placeholder="e.g. Jan 2027 or 18-Jan-2027"
                  value={preferredDate}
                  onChange={(e) => setPreferredDate(e.target.value)}
                />
              </div>

              <div className={styles.fieldGroup}>
                <label htmlFor="rad-travellers" className={styles.label}>
                  Expected Travellers
                </label>
                <div className={styles.travellerRow}>
                  <div className={styles.quickPills} role="group" aria-label="Quick traveller counts">
                    {TRAVELLER_QUICK_COUNTS.map((opt) => (
                      <button
                        key={opt.label}
                        type="button"
                        className={`${styles.quickPill} ${
                          Number(travellers) === opt.value ? styles.quickPillActive : ""
                        }`}
                        onClick={() => setTravellers(opt.value)}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  <input
                    id="rad-travellers"
                    type="number"
                    min={1}
                    max={500}
                    className={styles.numInput}
                    value={travellers}
                    onChange={(e) => setTravellers(e.target.value)}
                    aria-label="Number of travellers"
                  />
                </div>
              </div>
            </div>

            <div className={styles.fieldGroup}>
              <label htmlFor="rad-notes" className={styles.label}>
                Request / Notes
              </label>
              <textarea
                id="rad-notes"
                rows={3}
                className={styles.textarea}
                placeholder="Looking for a Jan 2027 weekend batch..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            <div className={styles.actions}>
              <button type="button" className={styles.cancelBtn} onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className={styles.submitBtn} disabled={submitting}>
                {submitting && <span className={styles.spinner} aria-hidden="true" />}
                <span>{submitting ? "Submitting..." : "Submit Request"}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
