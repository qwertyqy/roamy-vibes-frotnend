import React, { useEffect, useState, useMemo } from "react";
import {
  listAdminCategories,
  createAdminCategory,
  updateAdminCategory,
  deleteAdminCategory,
} from "../../services/admin.service";
import Loader from "../../components/common/Loader";
import styles from "./AdminCommon.module.css";

const EMPTY_CAT_FORM = {
  name: "",
  slug: "",
  description: "",
  status: "ACTIVE",
  display_order: 0,
};

export default function ManageCategories() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [mode, setMode] = useState(null); // null | "create" | "edit"
  const [activeItem, setActiveItem] = useState(null);
  const [form, setForm] = useState(EMPTY_CAT_FORM);
  const [saving, setSaving] = useState(false);
  const [alert, setAlert] = useState({ text: "", type: "" });
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const fetchCategories = async () => {
    setLoading(true);
    try {
      const data = await listAdminCategories();
      setCategories(Array.isArray(data) ? data : []);
    } catch (err) {
      setAlert({ text: "Failed to load categories: " + (err.response?.data?.detail || err.message), type: "error" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const showAlert = (text, type = "success") => setAlert({ text, type });

  const filteredCategories = useMemo(() => {
    return categories.filter((c) => {
      const matchesSearch =
        !searchTerm ||
        c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (c.slug && c.slug.toLowerCase().includes(searchTerm.toLowerCase()));
      const matchesStatus =
        statusFilter === "ALL" || c.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [categories, searchTerm, statusFilter]);

  const openCreate = () => {
    setForm(EMPTY_CAT_FORM);
    setMode("create");
    setAlert({ text: "", type: "" });
  };

  const openEdit = (cat) => {
    setForm({
      name: cat.name || "",
      slug: cat.slug || "",
      description: cat.description || "",
      status: cat.status || "ACTIVE",
      display_order: cat.display_order || 0,
    });
    setActiveItem(cat);
    setMode("edit");
    setAlert({ text: "", type: "" });
  };

  const closeModal = () => {
    setMode(null);
    setActiveItem(null);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return showAlert("Category name is required.", "error");

    setSaving(true);
    try {
      const payload = {
        ...form,
        display_order: Number(form.display_order) || 0,
      };

      if (mode === "create") {
        await createAdminCategory(payload);
        showAlert(`Category '${form.name}' created successfully!`, "success");
      } else {
        await updateAdminCategory(activeItem.id, payload);
        showAlert(`Category '${form.name}' updated successfully!`, "success");
      }
      closeModal();
      fetchCategories();
    } catch (err) {
      const msg = err.response?.data?.error?.message || err.response?.data?.detail || err.message;
      showAlert(msg, "error");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (cat) => {
    const newStatus = cat.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
    try {
      await updateAdminCategory(cat.id, {
        name: cat.name,
        slug: cat.slug,
        description: cat.description,
        status: newStatus,
        display_order: cat.display_order,
      });
      showAlert(`Category '${cat.name}' marked as ${newStatus}.`, "success");
      fetchCategories();
    } catch (err) {
      const msg = err.response?.data?.error?.message || err.response?.data?.detail || err.message;
      showAlert(msg, "error");
    }
  };

  const handleDelete = async () => {
    if (!confirmDeleteId) return;
    try {
      await deleteAdminCategory(confirmDeleteId);
      showAlert("Category deleted successfully.", "success");
      setConfirmDeleteId(null);
      fetchCategories();
    } catch (err) {
      const msg = err.response?.data?.error?.message || err.response?.data?.detail || err.message;
      showAlert(msg, "error");
      setConfirmDeleteId(null);
    }
  };

  const catToDelete = categories.find((c) => c.id === confirmDeleteId);

  return (
    <div className={styles.wrap}>
      {/* Header */}
      <div className={styles.header}>
        <div className={styles.titleArea}>
          <h1>Package Category Management</h1>
          <p className={styles.subtitle}>
            Manage travel package themes and collections (e.g. Spiritual, Honeymoon, Family).
          </p>
        </div>
        <div className={styles.toolbar}>
          <input
            type="text"
            className={styles.searchBox}
            placeholder="Search category or slug..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          <select
            className={styles.filterSelect}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="ALL">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
          </select>
          <button type="button" className={`${styles.btnSm} ${styles.btnPrimary}`} onClick={openCreate}>
            + Add Category
          </button>
        </div>
      </div>

      {/* Alert */}
      {alert.text && (
        <div className={`${styles.alert} ${alert.type === "error" ? styles.alertError : styles.alertSuccess}`} role="status">
          <span>{alert.text}</span>
          <button type="button" className={styles.alertClose} onClick={() => setAlert({ text: "", type: "" })} aria-label="Dismiss alert">✕</button>
        </div>
      )}

      {/* Table */}
      {loading ? (
        <Loader />
      ) : (
        <div className={styles.card}>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Category Name</th>
                  <th>Slug</th>
                  <th>Description</th>
                  <th>Packages Count</th>
                  <th>Display Order</th>
                  <th>Status</th>
                  <th style={{ textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredCategories.length === 0 ? (
                  <tr>
                    <td colSpan="7" className={styles.empty}>
                      <div className={styles.emptyIcon}>🏷️</div>
                      <p>No categories found matching criteria.</p>
                    </td>
                  </tr>
                ) : (
                  filteredCategories.map((cat) => (
                    <tr key={cat.id}>
                      <td>
                        <strong className={styles.mainName}>{cat.name}</strong>
                      </td>
                      <td><code>{cat.slug}</code></td>
                      <td style={{ color: "var(--muted)", maxWidth: 280 }}>
                        {cat.description || "—"}
                      </td>
                      <td>
                        <strong>{cat.package_count || 0}</strong> pkg(s)
                      </td>
                      <td>{cat.display_order}</td>
                      <td>
                        <span className={`${styles.badge} ${cat.status === "ACTIVE" ? styles.activeBadge : styles.inactiveBadge}`}>
                          {cat.status}
                        </span>
                      </td>
                      <td style={{ textAlign: "right" }}>
                        <div className={styles.rowActionGroup}>
                          <button
                            type="button"
                            className={styles.actionBtn}
                            onClick={() => openEdit(cat)}
                            title="Edit category"
                            aria-label={`Edit ${cat.name}`}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className={`${styles.actionBtn} ${
                              cat.status === "ACTIVE" ? styles.actionBtnDeactivate : styles.actionBtnActivate
                            }`}
                            onClick={() => handleToggleStatus(cat)}
                            title={cat.status === "ACTIVE" ? "Deactivate category" : "Activate category"}
                            aria-label={`${cat.status === "ACTIVE" ? "Deactivate" : "Activate"} ${cat.name}`}
                          >
                            {cat.status === "ACTIVE" ? "Deactivate" : "Activate"}
                          </button>
                          <button
                            type="button"
                            className={`${styles.actionBtn} ${styles.actionBtnDanger}`}
                            onClick={() => setConfirmDeleteId(cat.id)}
                            title="Delete category"
                            aria-label={`Delete ${cat.name}`}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add / Edit Modal */}
      {(mode === "create" || mode === "edit") && (
        <div className={styles.modalOverlay} onClick={closeModal}>
          <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h2>{mode === "create" ? "Add Package Category" : `Edit Category: ${activeItem?.name}`}</h2>
              <button type="button" className={styles.closeBtn} onClick={closeModal} aria-label="Close modal">✕</button>
            </div>
            <form onSubmit={handleSubmit} className={styles.form}>
              <div className={styles.grid2}>
                <div className={styles.field}>
                  <label>Category Name *</label>
                  <input
                    type="text"
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    placeholder="e.g. Luxury Wellness, Solo Explorer"
                    required
                    className={styles.input}
                  />
                </div>
                <div className={styles.field}>
                  <label>Slug (optional)</label>
                  <input
                    type="text"
                    name="slug"
                    value={form.slug}
                    onChange={handleChange}
                    placeholder="Auto-generated if left blank"
                    className={styles.input}
                  />
                </div>
              </div>

              <div className={styles.field}>
                <label>Description</label>
                <textarea
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  placeholder="Target audience, travel vibe and theme description..."
                  className={styles.textarea}
                  rows={3}
                />
              </div>

              <div className={styles.grid2}>
                <div className={styles.field}>
                  <label>Display Order</label>
                  <input
                    type="number"
                    name="display_order"
                    value={form.display_order}
                    onChange={handleChange}
                    className={styles.input}
                  />
                </div>
                <div className={styles.field}>
                  <label>Status</label>
                  <select
                    name="status"
                    value={form.status}
                    onChange={handleChange}
                    className={styles.select}
                  >
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="INACTIVE">INACTIVE</option>
                  </select>
                </div>
              </div>

              <div className={styles.formActions}>
                <button type="button" className={styles.btnSm} onClick={closeModal} disabled={saving}>
                  Cancel
                </button>
                <button type="submit" className={`${styles.btnSm} ${styles.btnPrimary}`} disabled={saving}>
                  {saving ? "Saving..." : mode === "create" ? "Create Category" : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      {confirmDeleteId && (
        <div className={styles.modalOverlay} onClick={() => setConfirmDeleteId(null)}>
          <div className={styles.confirmModal} onClick={(e) => e.stopPropagation()}>
            <div className={styles.confirmIcon}>⚠️</div>
            <h3>Delete Category?</h3>
            <p>
              Are you sure you want to delete <strong>{catToDelete?.name}</strong>?
              If packages are assigned to this category, deletion will be blocked by safe policies.
            </p>
            <div className={styles.actions} style={{ justifyContent: "center" }}>
              <button type="button" className={styles.actionBtn} onClick={() => setConfirmDeleteId(null)}>
                Cancel
              </button>
              <button type="button" className={`${styles.actionBtn} ${styles.actionBtnDangerSolid}`} onClick={handleDelete}>
                Yes, Delete Category
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
