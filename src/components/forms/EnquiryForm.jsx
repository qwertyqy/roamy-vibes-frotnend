import { useState } from "react";
import { createLead } from "../../services/lead.service";
import { errorMessage } from "../../services/api";
import { isEmail, isMobile } from "../../utils/validator";
import { VACATION_TYPES } from "../../utils/constants";
import { WHATSAPP_NUMBER } from "../../config/api";
import { whatsappLink } from "../../utils/helper";
import styles from "./EnquiryForm.module.css";

const empty = {
  name: "",
  city: "",
  email: "",
  mobile: "",
  whatsapp: "",
  destination: "",
  travel_date: "",
  people_count: "",
  vacation_type: "",
  consent: false,
};

export default function EnquiryForm({ source = "HOME_FORM", defaultDestination = "" }) {
  const [f, setF] = useState({ ...empty, destination: defaultDestination });
  const [sameWa, setSameWa] = useState(true);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [apiError, setApiError] = useState("");
  const [submittedName, setSubmittedName] = useState("");

  const set = (k) => (e) => {
    const value = e.target.type === "checkbox" ? e.target.checked : e.target.value;
    setF((prev) => ({ ...prev, [k]: value }));
    // Clear validation error on change
    if (errors[k]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[k];
        return next;
      });
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    const err = {};
    if (f.name.trim().length < 2) err.name = "Please enter your name (minimum 2 characters)";
    if (f.email.trim() && !isEmail(f.email.trim())) err.email = "Enter a valid email address";
    if (!isMobile(f.mobile)) err.mobile = "Enter a valid 10-digit mobile number";
    if (!f.consent) err.consent = "Please agree to be contacted for your travel itinerary";
    setErrors(err);
    if (Object.keys(err).length > 0) return;

    setBusy(true);
    setApiError("");
    try {
      await createLead({
        ...f,
        whatsapp: sameWa ? f.mobile : f.whatsapp,
        email: f.email.trim() || null,
        people_count: f.people_count ? Number(f.people_count) : null,
        source,
        utm: Object.fromEntries(new URLSearchParams(window.location.search)),
      });
      setSubmittedName(f.name);
      setDone(true);
    } catch (ex) {
      setApiError(errorMessage(ex));
    } finally {
      setBusy(false);
    }
  };

  const resetForm = () => {
    setF({ ...empty, destination: defaultDestination });
    setSameWa(true);
    setErrors({});
    setApiError("");
    setSubmittedName("");
    setDone(false);
  };

  if (done) {
    return (
      <div className={styles.successCard}>
        <div className={styles.successIcon}>✓</div>
        <h3 className={styles.successTitle}>Consultation Request Received!</h3>
        <p className={styles.successDesc}>
          Thank you, <strong>{submittedName || "valued traveler"}</strong>! Our dedicated luxury travel concierge has received your travel inquiry and will prepare a bespoke itinerary for you shortly.
        </p>
        <div className={styles.successActions}>
          {WHATSAPP_NUMBER && (
            <a
              className={styles.whatsappBtn}
              href={whatsappLink(
                WHATSAPP_NUMBER,
                `Hi Roamy Vibes, I just submitted an inquiry for ${f.destination || "a holiday"}. Looking forward to discussing details!`
              )}
              target="_blank"
              rel="noreferrer"
            >
              <span>💬 Chat with Us on WhatsApp</span>
            </a>
          )}
          <button type="button" className={styles.resetBtn} onClick={resetForm}>
            <span>↻ Submit Another Inquiry</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <form className={styles.formContainer} onSubmit={submit} noValidate>
      {apiError && (
        <div className={styles.apiAlert} role="alert">
          <span>⚠</span>
          <span>{apiError}</span>
        </div>
      )}

      <div className={styles.grid2}>
        {/* Full Name */}
        <div className={styles.inputGroup}>
          <label htmlFor="enquiry-name" className={styles.inputLabel}>
            Full Name <span className={styles.requiredStar}>*</span>
          </label>
          <input
            id="enquiry-name"
            type="text"
            placeholder="e.g. Rahul Sharma"
            required
            value={f.name}
            onChange={set("name")}
            className={`${styles.inputField} ${errors.name ? styles.inputError : ""}`}
            autoComplete="name"
          />
          {errors.name && <span className={styles.errorText}>⚠ {errors.name}</span>}
        </div>

        {/* City of Residence */}
        <div className={styles.inputGroup}>
          <label htmlFor="enquiry-city" className={styles.inputLabel}>
            City of Residence
          </label>
          <input
            id="enquiry-city"
            type="text"
            placeholder="e.g. Mumbai, Bangalore, Delhi"
            value={f.city}
            onChange={set("city")}
            className={styles.inputField}
            autoComplete="address-level2"
          />
        </div>

        {/* Email */}
        <div className={styles.inputGroup}>
          <label htmlFor="enquiry-email" className={styles.inputLabel}>
            Email Address
          </label>
          <input
            id="enquiry-email"
            type="email"
            placeholder="e.g. rahul@example.com"
            value={f.email}
            onChange={set("email")}
            className={`${styles.inputField} ${errors.email ? styles.inputError : ""}`}
            autoComplete="email"
          />
          {errors.email && <span className={styles.errorText}>⚠ {errors.email}</span>}
        </div>

        {/* Phone number */}
        <div className={styles.inputGroup}>
          <label htmlFor="enquiry-phone" className={styles.inputLabel}>
            Phone Number <span className={styles.requiredStar}>*</span>
          </label>
          <input
            id="enquiry-phone"
            type="tel"
            required
            placeholder="+91 98765 43210"
            value={f.mobile}
            onChange={set("mobile")}
            className={`${styles.inputField} ${errors.mobile ? styles.inputError : ""}`}
            autoComplete="tel"
          />
          {errors.mobile && <span className={styles.errorText}>⚠ {errors.mobile}</span>}
        </div>

        {/* WhatsApp number */}
        <div className={styles.inputGroup}>
          <label htmlFor="enquiry-whatsapp" className={styles.inputLabel}>
            WhatsApp Number
          </label>
          <input
            id="enquiry-whatsapp"
            type="tel"
            placeholder="+91 98765 43210"
            value={sameWa ? f.mobile : f.whatsapp}
            onChange={set("whatsapp")}
            disabled={sameWa}
            className={`${styles.inputField} ${sameWa ? styles.inputFieldDisabled : ""}`}
          />
        </div>

        {/* Travel Destination */}
        <div className={styles.inputGroup}>
          <label htmlFor="enquiry-destination" className={styles.inputLabel}>
            Desired Destination
          </label>
          <input
            id="enquiry-destination"
            type="text"
            placeholder="e.g. Kashmir, Bali, Switzerland"
            value={f.destination}
            onChange={set("destination")}
            className={styles.inputField}
          />
        </div>

        {/* Date of travel */}
        <div className={styles.inputGroup}>
          <label htmlFor="enquiry-date" className={styles.inputLabel}>
            Estimated Travel Month
          </label>
          <input
            id="enquiry-date"
            type="month"
            value={f.travel_date}
            onChange={set("travel_date")}
            className={styles.inputField}
          />
        </div>

        {/* Number of people */}
        <div className={styles.inputGroup}>
          <label htmlFor="enquiry-people" className={styles.inputLabel}>
            Number of Travelers
          </label>
          <input
            id="enquiry-people"
            type="number"
            min="1"
            placeholder="e.g. 2"
            value={f.people_count}
            onChange={set("people_count")}
            className={styles.inputField}
          />
        </div>

        {/* Vacation style preference */}
        <div className={`${styles.inputGroup} ${styles.fullWidth}`}>
          <label htmlFor="enquiry-vacation-type" className={styles.inputLabel}>
            Vacation Style / Experience
          </label>
          <select
            id="enquiry-vacation-type"
            value={f.vacation_type}
            onChange={set("vacation_type")}
            className={styles.selectField}
          >
            <option value="">Select vacation preference (optional)</option>
            {VACATION_TYPES.map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Checkboxes */}
      <label className={styles.checkboxWrapper}>
        <input
          type="checkbox"
          checked={sameWa}
          onChange={(e) => setSameWa(e.target.checked)}
          className={styles.checkboxInput}
        />
        <span>WhatsApp number is the same as my phone number</span>
      </label>

      <label className={styles.checkboxWrapper}>
        <input
          type="checkbox"
          checked={f.consent}
          onChange={set("consent")}
          className={styles.checkboxInput}
        />
        <span>
          I agree to be contacted by Roamy Vibes travel specialists regarding my custom itinerary (privacy policy applies).
        </span>
      </label>
      {errors.consent && (
        <span className={styles.errorText} style={{ marginBottom: 12 }}>
          ⚠ {errors.consent}
        </span>
      )}

      {/* Submit Button */}
      <button type="submit" className={styles.submitBtn} disabled={busy}>
        {busy ? (
          <>
            <span className={styles.btnSpinner} aria-hidden="true" />
            <span>Sending Request...</span>
          </>
        ) : (
          <>
            <span>Request Free Custom Itinerary</span>
            <span aria-hidden="true">✦</span>
          </>
        )}
      </button>
    </form>
  );
}
