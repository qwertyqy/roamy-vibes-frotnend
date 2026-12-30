import React, { useState } from "react";
import styles from "./AdminCommon.module.css";
import { groupToursAdminService } from "../../services/groupToursAdmin.service";
import { errorMessage } from "../../services/api";

export function QuickAddCityModal({ open, onClose, onCreated }) {
  const [name, setName] = useState("");
  const [state, setState] = useState("");
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState(null);

  if (!open) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    try {
      setLoading(true);
      setErr(null);
      const res = await groupToursAdminService.createCity({
        name: name.trim(),
        state: state.trim() || null,
        code: code.trim().toUpperCase() || null,
        active: true,
      });
      onCreated && onCreated(res);
      onClose();
    } catch (error) {
      setErr(errorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={`${styles.modal} ${styles.gtModal}`} onClick={(e) => e.stopPropagation()} style={{ maxWidth: 400 }}>
        <h3 style={{ margin: "0 0 16px" }}>+ New Departure City</h3>
        {err && <div className={`${styles.alert} ${styles.alertError}`}>{err}</div>}
        <form onSubmit={handleSubmit}>
          <div className={styles.formGroup}>
            <label>City Name *</label>
            <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Coimbatore" />
          </div>
          <div className={styles.formGroup}>
            <label>State</label>
            <input value={state} onChange={(e) => setState(e.target.value)} placeholder="e.g. Tamil Nadu" />
          </div>
          <div className={styles.formGroup}>
            <label>Code</label>
            <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="e.g. CJB" />
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 20 }}>
            <button type="button" className={styles.btnSecondary} onClick={onClose}>Cancel</button>
            <button type="submit" className={styles.btnPrimary} disabled={loading}>
              {loading ? "Adding..." : "Add City"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function QuickAddTagModal({ open, onClose, onCreated }) {
  const [labelEn, setLabelEn] = useState("");
  const [slug, setSlug] = useState("");
  const [colour, setColour] = useState("#4f46e5");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState(null);

  if (!open) return null;

  const handleEnChange = (val) => {
    setLabelEn(val);
    setSlug(val.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, ""));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!slug.trim()) return;
    try {
      setLoading(true);
      setErr(null);
      const res = await groupToursAdminService.createTag({
        slug: slug.trim(),
        labels: { en: labelEn.trim() },
        colour,
        show_in_filter: true,
        show_as_badge: true,
        active: true,
      });
      onCreated && onCreated(res);
      onClose();
    } catch (error) {
      setErr(errorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={`${styles.modal} ${styles.gtModal}`} onClick={(e) => e.stopPropagation()} style={{ maxWidth: 400 }}>
        <h3 style={{ margin: "0 0 16px" }}>+ New Tour Tag</h3>
        {err && <div className={`${styles.alert} ${styles.alertError}`}>{err}</div>}
        <form onSubmit={handleSubmit}>
          <div className={styles.formGroup}>
            <label>Tag Label (English) *</label>
            <input required value={labelEn} onChange={(e) => handleEnChange(e.target.value)} placeholder="e.g. Adventure" />
          </div>
          <div className={styles.formGroup}>
            <label>Slug *</label>
            <input required value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="e.g. adventure" />
          </div>
          <div className={styles.formGroup}>
            <label>Color</label>
            <input type="color" value={colour} onChange={(e) => setColour(e.target.value)} style={{ width: "100%", height: 38 }} />
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 20 }}>
            <button type="button" className={styles.btnSecondary} onClick={onClose}>Cancel</button>
            <button type="submit" className={styles.btnPrimary} disabled={loading}>
              {loading ? "Adding..." : "Add Tag"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function QuickAddLeaderModal({ open, onClose, languages = [], onCreated }) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [selectedLangIds, setSelectedLangIds] = useState([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState(null);

  if (!open) return null;

  const toggleLang = (id) => {
    setSelectedLangIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    try {
      setLoading(true);
      setErr(null);
      const res = await groupToursAdminService.createTourLeader({
        name: name.trim(),
        phone: phone.trim() || null,
        language_ids: selectedLangIds,
        active: true,
      });
      onCreated && onCreated(res);
      onClose();
    } catch (error) {
      setErr(errorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={`${styles.modal} ${styles.gtModal}`} onClick={(e) => e.stopPropagation()} style={{ maxWidth: 440 }}>
        <h3 style={{ margin: "0 0 16px" }}>+ New Tour Leader</h3>
        {err && <div className={`${styles.alert} ${styles.alertError}`}>{err}</div>}
        <form onSubmit={handleSubmit}>
          <div className={styles.formGroup}>
            <label>Leader Name *</label>
            <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Ramesh Varma" />
          </div>
          <div className={styles.formGroup}>
            <label>Phone</label>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 9876543210" />
          </div>
          <div className={styles.formGroup}>
            <label>Languages</label>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", padding: 6, border: "1px solid #cbd5e1", borderRadius: 6 }}>
              {languages.map((l) => {
                const sel = selectedLangIds.includes(l.id);
                return (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => toggleLang(l.id)}
                    style={{
                      padding: "4px 8px",
                      borderRadius: 12,
                      fontSize: "0.78rem",
                      fontWeight: 600,
                      cursor: "pointer",
                      border: sel ? "1px solid #0d9488" : "1px solid #cbd5e1",
                      background: sel ? "#0d9488" : "#fff",
                      color: sel ? "#fff" : "#334155",
                    }}
                  >
                    {sel ? "✓ " : "+ "} {l.name}
                  </button>
                );
              })}
            </div>
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 20 }}>
            <button type="button" className={styles.btnSecondary} onClick={onClose}>Cancel</button>
            <button type="submit" className={styles.btnPrimary} disabled={loading}>
              {loading ? "Adding..." : "Add Leader"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
