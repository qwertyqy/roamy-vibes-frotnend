import React, { useEffect, useState } from "react";
import {
  listAdminDestinations,
  updateAdminDestination,
  listAdminRegions,
  updateAdminRegion,
  listAdminCategories,
  updateAdminCategory,
} from "../../services/admin.service";
import Loader from "../../components/common/Loader";
import styles from "./AdminCommon.module.css";

export default function DisplaySettings() {
  const [activeTab, setActiveTab] = useState("destinations"); // "destinations" | "regions" | "categories"
  const [destinations, setDestinations] = useState([]);
  const [regions, setRegions] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);
  const [alert, setAlert] = useState({ text: "", type: "" });

  const loadAll = async () => {
    setLoading(true);
    try {
      const [d, r, c] = await Promise.all([
        listAdminDestinations(),
        listAdminRegions(),
        listAdminCategories(),
      ]);
      setDestinations(Array.isArray(d) ? d : []);
      setRegions(Array.isArray(r) ? r : []);
      setCategories(Array.isArray(c) ? c : []);
    } catch (err) {
      setAlert({ text: "Failed to load display settings: " + (err.response?.data?.detail || err.message), type: "error" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const showAlert = (text, type = "success") => setAlert({ text, type });

  // Update Destination Display Setting
  const updateDestSetting = async (dest, changes) => {
    setSavingId(`dest-${dest.id}`);
    try {
      await updateAdminDestination(dest.id, {
        name: dest.name,
        slug: dest.slug,
        type: dest.type,
        parent_id: dest.parent_id,
        description: dest.description,
        image_url: dest.image_url,
        sort_order: changes.sort_order !== undefined ? Number(changes.sort_order) : dest.sort_order,
        is_active: changes.is_active !== undefined ? changes.is_active : dest.is_active,
        status: (changes.is_active ?? dest.is_active) ? "ACTIVE" : "INACTIVE",
        is_coming_soon: changes.is_coming_soon !== undefined ? changes.is_coming_soon : dest.is_coming_soon,
      });
      showAlert(`Updated '${dest.name}' display settings.`);
      loadAll();
    } catch (err) {
      const msg = err.response?.data?.error?.message || err.response?.data?.detail || err.message;
      showAlert(msg, "error");
    } finally {
      setSavingId(null);
    }
  };

  // Update Region Display Setting
  const updateRegionSetting = async (reg, changes) => {
    setSavingId(`reg-${reg.id}`);
    try {
      await updateAdminRegion(reg.id, {
        name: reg.name,
        slug: reg.slug,
        destination_id: reg.destination_id,
        description: reg.description,
        cover_image: reg.cover_image,
        status: (changes.is_active ?? (reg.status === "ACTIVE")) ? "ACTIVE" : "INACTIVE",
        display_order: changes.display_order !== undefined ? Number(changes.display_order) : reg.display_order,
      });
      showAlert(`Updated '${reg.name}' display settings.`);
      loadAll();
    } catch (err) {
      const msg = err.response?.data?.error?.message || err.response?.data?.detail || err.message;
      showAlert(msg, "error");
    } finally {
      setSavingId(null);
    }
  };

  // Update Category Display Setting
  const updateCategorySetting = async (cat, changes) => {
    setSavingId(`cat-${cat.id}`);
    try {
      await updateAdminCategory(cat.id, {
        name: cat.name,
        slug: cat.slug,
        description: cat.description,
        status: (changes.is_active ?? (cat.status === "ACTIVE")) ? "ACTIVE" : "INACTIVE",
        display_order: changes.display_order !== undefined ? Number(changes.display_order) : cat.display_order,
      });
      showAlert(`Updated '${cat.name}' display settings.`);
      loadAll();
    } catch (err) {
      const msg = err.response?.data?.error?.message || err.response?.data?.detail || err.message;
      showAlert(msg, "error");
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className={styles.wrap}>
      <div className={styles.header}>
        <div className={styles.titleArea}>
          <h1>Display & Hierarchy Settings</h1>
          <p className={styles.subtitle}>
            Control display order, Coming Soon indicators, and public visibility across modules.
          </p>
        </div>
        <div className={styles.toolbar}>
          <button
            className={`${styles.btnSm} ${activeTab === "destinations" ? styles.btnPrimary : ""}`}
            onClick={() => setActiveTab("destinations")}
          >
            Destinations ({destinations.length})
          </button>
          <button
            className={`${styles.btnSm} ${activeTab === "regions" ? styles.btnPrimary : ""}`}
            onClick={() => setActiveTab("regions")}
          >
            Regions ({regions.length})
          </button>
          <button
            className={`${styles.btnSm} ${activeTab === "categories" ? styles.btnPrimary : ""}`}
            onClick={() => setActiveTab("categories")}
          >
            Categories ({categories.length})
          </button>
        </div>
      </div>

      {alert.text && (
        <div className={`${styles.alert} ${alert.type === "error" ? styles.alertError : styles.alertSuccess}`}>
          <span>{alert.text}</span>
          <button className={styles.alertClose} onClick={() => setAlert({ text: "", type: "" })}>✕</button>
        </div>
      )}

      {loading ? (
        <Loader />
      ) : activeTab === "destinations" ? (
        <div className={styles.card}>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Destination Name</th>
                  <th>Type</th>
                  <th>Packages</th>
                  <th>Display Sort Order</th>
                  <th>Coming Soon</th>
                  <th>Public Status</th>
                  <th style={{ textAlign: "right" }}>Quick Actions</th>
                </tr>
              </thead>
              <tbody>
                {destinations.map((d) => (
                  <tr key={d.id}>
                    <td>
                      <strong>{d.name}</strong>
                      <div className={styles.subText}>{d.slug}</div>
                    </td>
                    <td><span className="badge">{d.type}</span></td>
                    <td>{d.package_count || 0}</td>
                    <td>
                      <input
                        type="number"
                        defaultValue={d.sort_order}
                        style={{ width: 80, padding: "4px 8px", borderRadius: 6, border: "1px solid var(--border)", background: "var(--surface-alt)", color: "var(--text)" }}
                        onBlur={(e) => {
                          if (Number(e.target.value) !== d.sort_order) {
                            updateDestSetting(d, { sort_order: e.target.value });
                          }
                        }}
                      />
                    </td>
                    <td>
                      <label className={styles.checkRow} style={{ margin: 0 }}>
                        <input
                          type="checkbox"
                          checked={Boolean(d.is_coming_soon)}
                          onChange={(e) => updateDestSetting(d, { is_coming_soon: e.target.checked })}
                          disabled={savingId === `dest-${d.id}`}
                        />
                        <span>{d.is_coming_soon ? "Coming Soon" : "Available"}</span>
                      </label>
                    </td>
                    <td>
                      <span className={`${styles.badge} ${d.status === "ACTIVE" ? styles.activeBadge : styles.inactiveBadge}`}>
                        {d.status}
                      </span>
                    </td>
                    <td style={{ textAlign: "right" }}>
                      <button
                        className={`${styles.btnSm} ${d.status === "ACTIVE" ? styles.btnDanger : styles.btnSuccess}`}
                        onClick={() => updateDestSetting(d, { is_active: d.status !== "ACTIVE" })}
                        disabled={savingId === `dest-${d.id}`}
                      >
                        {d.status === "ACTIVE" ? "Hide from Public" : "Show on Public"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : activeTab === "regions" ? (
        <div className={styles.card}>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Region Name</th>
                  <th>Destination ID</th>
                  <th>Packages</th>
                  <th>Display Sort Order</th>
                  <th>Public Status</th>
                  <th style={{ textAlign: "right" }}>Quick Actions</th>
                </tr>
              </thead>
              <tbody>
                {regions.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <strong>{r.name}</strong>
                      <div className={styles.subText}>{r.slug}</div>
                    </td>
                    <td>{r.destination_id}</td>
                    <td>{r.package_count || 0}</td>
                    <td>
                      <input
                        type="number"
                        defaultValue={r.display_order}
                        style={{ width: 80, padding: "4px 8px", borderRadius: 6, border: "1px solid var(--border)", background: "var(--surface-alt)", color: "var(--text)" }}
                        onBlur={(e) => {
                          if (Number(e.target.value) !== r.display_order) {
                            updateRegionSetting(r, { display_order: e.target.value });
                          }
                        }}
                      />
                    </td>
                    <td>
                      <span className={`${styles.badge} ${r.status === "ACTIVE" ? styles.activeBadge : styles.inactiveBadge}`}>
                        {r.status}
                      </span>
                    </td>
                    <td style={{ textAlign: "right" }}>
                      <button
                        className={`${styles.btnSm} ${r.status === "ACTIVE" ? styles.btnDanger : styles.btnSuccess}`}
                        onClick={() => updateRegionSetting(r, { is_active: r.status !== "ACTIVE" })}
                        disabled={savingId === `reg-${r.id}`}
                      >
                        {r.status === "ACTIVE" ? "Hide from Public" : "Show on Public"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className={styles.card}>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Category Name</th>
                  <th>Slug</th>
                  <th>Packages</th>
                  <th>Display Sort Order</th>
                  <th>Status</th>
                  <th style={{ textAlign: "right" }}>Quick Actions</th>
                </tr>
              </thead>
              <tbody>
                {categories.map((c) => (
                  <tr key={c.id}>
                    <td><strong>{c.name}</strong></td>
                    <td><code>{c.slug}</code></td>
                    <td>{c.package_count || 0}</td>
                    <td>
                      <input
                        type="number"
                        defaultValue={c.display_order}
                        style={{ width: 80, padding: "4px 8px", borderRadius: 6, border: "1px solid var(--border)", background: "var(--surface-alt)", color: "var(--text)" }}
                        onBlur={(e) => {
                          if (Number(e.target.value) !== c.display_order) {
                            updateCategorySetting(c, { display_order: e.target.value });
                          }
                        }}
                      />
                    </td>
                    <td>
                      <span className={`${styles.badge} ${c.status === "ACTIVE" ? styles.activeBadge : styles.inactiveBadge}`}>
                        {c.status}
                      </span>
                    </td>
                    <td style={{ textAlign: "right" }}>
                      <button
                        className={`${styles.btnSm} ${c.status === "ACTIVE" ? styles.btnDanger : styles.btnSuccess}`}
                        onClick={() => updateCategorySetting(c, { is_active: c.status !== "ACTIVE" })}
                        disabled={savingId === `cat-${c.id}`}
                      >
                        {c.status === "ACTIVE" ? "Deactivate" : "Activate"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
