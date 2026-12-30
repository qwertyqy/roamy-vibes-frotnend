import { useCallback, useEffect, useMemo, useState } from "react";
import useApi from "../../hooks/useApi";
import useAuth from "../../hooks/useAuth";
import {
  createStaff,
  deleteUser,
  listUsers,
  updateUser,
} from "../../services/user.service";
import { errorMessage } from "../../services/api";
import { ROLES, STAFF_ROLES } from "../../utils/constants";
import { formatDate } from "../../utils/formatter";
import Loader from "../../components/common/Loader";
import ErrorState from "../../components/common/ErrorState";
import EmptyState from "../../components/common/EmptyState";
import styles from "./Users.module.css";

const ALL_ROLE_OPTIONS = Object.values(ROLES);
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

function getInitials(name, email) {
  const src = (name || email || "U").trim();
  const parts = src.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return src.slice(0, 2).toUpperCase();
}

function getRoleMeta(role) {
  switch (role) {
    case ROLES.SUPER_ADMIN:
      return { label: "Super Admin", cls: styles.roleSuperAdmin };
    case ROLES.ADMIN:
      return { label: "Admin", cls: styles.roleAdmin };
    case ROLES.CUSTOMER:
      return { label: "Customer", cls: styles.roleCustomer };
    default:
      return {
        label: role ? role.replaceAll("_", " ") : "Unknown",
        cls: styles.roleStaff,
      };
  }
}

function formatRoleOption(role) {
  return role
    .split("_")
    .map((part) => part.charAt(0) + part.slice(1).toLowerCase())
    .join(" ");
}

export default function Users() {
  const { user: currentUser } = useAuth();
  const { data, loading, error, run } = useApi(() => listUsers(), []);

  // Filters & Pagination
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Add Employee modal
  const [addOpen, setAddOpen] = useState(false);
  const [addForm, setAddForm] = useState({
    name: "",
    email: "",
    mobile: "",
    password: "",
    role: ROLES.SALES_EXECUTIVE,
  });
  const [addErr, setAddErr] = useState("");
  const [addSubmitting, setAddSubmitting] = useState(false);

  // Edit User modal
  const [editTarget, setEditTarget] = useState(null);
  const [editForm, setEditForm] = useState({
    name: "",
    email: "",
    mobile: "",
    role: ROLES.CUSTOMER,
  });
  const [editErr, setEditErr] = useState("");
  const [editSubmitting, setEditSubmitting] = useState(false);

  // Status / Delete Confirmation modals
  const [confirmState, setConfirmState] = useState(null); // { type: "deactivate" | "delete", user }
  const [confirmSubmitting, setConfirmSubmitting] = useState(false);
  const [togglingId, setTogglingId] = useState(null);

  // Toast
  const [toast, setToast] = useState(null);
  const showToast = useCallback((type, msg) => {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 4000);
  }, []);

  const isSuperAdminActor = currentUser?.role === ROLES.SUPER_ADMIN;

  // Escape key closes active top modal safely when not submitting
  useEffect(() => {
    if (!confirmState && !addOpen && !editTarget) return undefined;
    const onKeyDown = (e) => {
      if (e.key !== "Escape") return;
      if (confirmState) {
        if (!confirmSubmitting) setConfirmState(null);
        return;
      }
      if (editTarget) {
        if (!editSubmitting) setEditTarget(null);
        return;
      }
      if (addOpen && !addSubmitting) {
        setAddOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [confirmState, confirmSubmitting, editTarget, editSubmitting, addOpen, addSubmitting]);

  const users = useMemo(() => (Array.isArray(data) ? data : []), [data]);

  // Summary metrics derived directly from live /users list
  const summary = useMemo(() => {
    let active = 0;
    let disabled = 0;
    let staff = 0;
    let customers = 0;

    for (const u of users) {
      if (u.is_active) active += 1;
      else disabled += 1;

      if (u.role && u.role !== ROLES.CUSTOMER) staff += 1;
      else customers += 1;
    }

    return {
      total: users.length,
      active,
      disabled,
      staff,
      customers,
    };
  }, [users]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter === "STAFF_ONLY") {
        if (!u.role || u.role === ROLES.CUSTOMER) return false;
      } else if (roleFilter && u.role !== roleFilter) {
        return false;
      }

      if (statusFilter === "ACTIVE" && !u.is_active) return false;
      if (statusFilter === "DISABLED" && u.is_active) return false;

      if (q) {
        const hay = [u.name, u.email, u.mobile]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [users, search, roleFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);

  useEffect(() => {
    setPage(1);
  }, [search, roleFilter, statusFilter, pageSize]);

  useEffect(() => {
    if (page > totalPages) {
      setPage(totalPages);
    }
  }, [page, totalPages]);

  const paginated = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, safePage, pageSize]);

  const hasFilters = Boolean(search.trim() || roleFilter || statusFilter);

  const clearFilters = () => {
    setSearch("");
    setRoleFilter("");
    setStatusFilter("");
    setPage(1);
  };

  // Allowed staff creation roles based on backend rule
  const creatableStaffRoles = useMemo(
    () =>
      STAFF_ROLES.filter(
        (role) => role !== ROLES.SUPER_ADMIN || isSuperAdminActor
      ),
    [isSuperAdminActor]
  );

  const openAddModal = () => {
    setAddErr("");
    setAddOpen(true);
  };

  const handleCreateEmployee = async (e) => {
    e.preventDefault();
    if (addSubmitting) return;
    setAddErr("");

    const trimmedName = addForm.name.trim();
    const trimmedEmail = addForm.email.trim().toLowerCase();
    const trimmedMobile = addForm.mobile.trim();

    if (trimmedName.length < 2) {
      setAddErr("Name must be at least 2 characters.");
      return;
    }
    if (!EMAIL_RE.test(trimmedEmail)) {
      setAddErr("Enter a valid email address.");
      return;
    }
    if (!addForm.password || addForm.password.length < 8) {
      setAddErr("Temporary password must be at least 8 characters.");
      return;
    }
    if (!creatableStaffRoles.includes(addForm.role)) {
      setAddErr("You are not permitted to assign this role.");
      return;
    }

    setAddSubmitting(true);
    try {
      const created = await createStaff({
        name: trimmedName,
        email: trimmedEmail,
        mobile: trimmedMobile || null,
        password: addForm.password,
        role: addForm.role,
      });
      setAddOpen(false);
      setAddForm({
        name: "",
        email: "",
        mobile: "",
        password: "",
        role: ROLES.SALES_EXECUTIVE,
      });
      await run();
      showToast("success", `Employee ${created?.name || trimmedName} created.`);
    } catch (ex) {
      setAddErr(errorMessage(ex));
    } finally {
      setAddSubmitting(false);
    }
  };

  const openEditModal = (u) => {
    setEditErr("");
    setEditTarget(u);
    setEditForm({
      name: u.name || "",
      email: u.email || "",
      mobile: u.mobile || "",
      role: u.role || ROLES.CUSTOMER,
    });
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editTarget || editSubmitting) return;
    setEditErr("");

    const trimmedName = editForm.name.trim();
    const trimmedEmail = editForm.email.trim().toLowerCase();
    const trimmedMobile = editForm.mobile.trim();
    const isSelf = editTarget.id === currentUser?.id;

    if (trimmedName.length < 2) {
      setEditErr("Name must be at least 2 characters.");
      return;
    }
    if (!EMAIL_RE.test(trimmedEmail)) {
      setEditErr("Enter a valid email address.");
      return;
    }

    const payload = {
      name: trimmedName,
      email: trimmedEmail,
      mobile: trimmedMobile || null,
    };
    if (!isSelf && editForm.role !== editTarget.role) {
      payload.role = editForm.role;
    }

    setEditSubmitting(true);
    try {
      const updated = await updateUser(editTarget.id, payload);
      setEditTarget(null);
      await run();
      showToast("success", `Updated ${updated?.name || trimmedName}.`);
    } catch (ex) {
      setEditErr(errorMessage(ex));
    } finally {
      setEditSubmitting(false);
    }
  };

  const handleActivateUser = async (u) => {
    if (togglingId !== null) return;
    setTogglingId(u.id);
    try {
      const updated = await updateUser(u.id, { is_active: true });
      await run();
      showToast("success", `Activated ${updated?.name || u.name}.`);
    } catch (ex) {
      showToast("error", errorMessage(ex));
    } finally {
      setTogglingId(null);
    }
  };

  const handleConfirmAction = async () => {
    if (!confirmState || confirmSubmitting) return;
    const { type, user } = confirmState;
    setConfirmSubmitting(true);
    try {
      if (type === "deactivate") {
        const updated = await updateUser(user.id, { is_active: false });
        await run();
        showToast("success", `Deactivated ${updated?.name || user.name}.`);
      } else if (type === "delete") {
        await deleteUser(user.id);
        await run();
        showToast("success", `Deleted user ${user.name}.`);
      }
      setConfirmState(null);
    } catch (ex) {
      setConfirmState(null);
      showToast("error", errorMessage(ex));
    } finally {
      setConfirmSubmitting(false);
    }
  };

  const rangeStart = filtered.length === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const rangeEnd = Math.min(filtered.length, safePage * pageSize);

  return (
    <div className={styles.wrap}>
      {toast && (
        <div
          className={`${styles.toast} ${
            toast.type === "error" ? styles.toastError : styles.toastSuccess
          }`}
          role="status"
          aria-live="polite"
        >
          {toast.msg}
        </div>
      )}

      {/* ── Page Header ──────────────────────────────────────────────────── */}
      <div className={styles.header}>
        <div className={styles.titleArea}>
          <h1 className={styles.title}>Employees &amp; Users</h1>
          <p className={styles.subtitle}>
            Manage staff roles, account permissions, activation status, and registered travellers.
          </p>
        </div>
        <div className={styles.headerActions}>
          <button
            type="button"
            className={styles.btnPrimary}
            onClick={openAddModal}
          >
            + Add Employee
          </button>
        </div>
      </div>

      {/* ── Summary Cards ────────────────────────────────────────────────── */}
      {(!loading || Boolean(data)) && !error && (
        <div className={styles.summaryGrid} aria-label="User summary metrics">
          <div className={styles.summaryCard}>
            <div>
              <div className={styles.summaryLabel}>Total Users</div>
              <div className={styles.summaryValue}>{summary.total}</div>
              <div className={styles.summaryHint}>
                {summary.staff} staff · {summary.customers} customers
              </div>
            </div>
            <div className={`${styles.summaryIcon} ${styles.iconTeal}`} aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
            </div>
          </div>

          <div className={styles.summaryCard}>
            <div>
              <div className={styles.summaryLabel}>Active Users</div>
              <div className={styles.summaryValue}>{summary.active}</div>
              <div className={styles.summaryHint}>Enabled for sign-in</div>
            </div>
            <div className={`${styles.summaryIcon} ${styles.iconEmerald}`} aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                <polyline points="22 4 12 14.01 9 11.01" />
              </svg>
            </div>
          </div>

          <div className={styles.summaryCard}>
            <div>
              <div className={styles.summaryLabel}>Disabled Users</div>
              <div className={styles.summaryValue}>{summary.disabled}</div>
              <div className={styles.summaryHint}>Suspended access</div>
            </div>
            <div className={`${styles.summaryIcon} ${styles.iconCoral}`} aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <line x1="4.93" y1="4.93" x2="19.07" y2="19.07" />
              </svg>
            </div>
          </div>

          <div className={styles.summaryCard}>
            <div>
              <div className={styles.summaryLabel}>Admin &amp; Staff</div>
              <div className={styles.summaryValue}>{summary.staff}</div>
              <div className={styles.summaryHint}>Portal operators &amp; admins</div>
            </div>
            <div className={`${styles.summaryIcon} ${styles.iconBlue}`} aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              </svg>
            </div>
          </div>
        </div>
      )}

      {/* ── Search & Filters Toolbar ─────────────────────────────────────── */}
      {(!loading || Boolean(data)) && !error && (
        <div className={styles.toolbarCard}>
          <div className={styles.toolbarGrid}>
            <div className={styles.searchWrap}>
              <svg
                className={styles.searchIcon}
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                type="search"
                className={styles.searchInput}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name or email..."
                aria-label="Search users by name or email"
              />
              {search && (
                <button
                  type="button"
                  className={styles.clearSearchBtn}
                  onClick={() => setSearch("")}
                  aria-label="Clear search query"
                >
                  ✕
                </button>
              )}
            </div>

            <select
              className={styles.filterSelect}
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              aria-label="Filter users by role"
            >
              <option value="">All Roles</option>
              <option value="STAFF_ONLY">All Admin &amp; Staff</option>
              {ALL_ROLE_OPTIONS.map((r) => (
                <option key={r} value={r}>
                  {formatRoleOption(r)}
                </option>
              ))}
            </select>

            <select
              className={styles.filterSelect}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter users by account status"
            >
              <option value="">All Statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="DISABLED">Disabled</option>
            </select>

            <button
              type="button"
              className={styles.btnSecondary}
              onClick={clearFilters}
              disabled={!hasFilters}
            >
              Clear filters
            </button>
          </div>

          <div className={styles.toolbarMeta}>
            <span>
              Showing <strong>{filtered.length}</strong> of <strong>{users.length}</strong> users
            </span>
            <label className={styles.pageSizeWrap}>
              <span>Rows per page</span>
              <select
                className={styles.pageSizeSelect}
                value={pageSize}
                onChange={(e) => setPageSize(Number(e.target.value))}
                aria-label="Rows per page"
              >
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
              </select>
            </label>
          </div>
        </div>
      )}

      {/* ── Table / Loading / Error / Empty States ───────────────────────── */}
      {loading && !data ? (
        <Loader label="Loading users..." />
      ) : error && !data ? (
        <ErrorState message={error} onRetry={run} />
      ) : filtered.length > 0 ? (
        <div className={styles.tableCard}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>User</th>
                <th>Email &amp; Contact</th>
                <th>Role</th>
                <th>Status</th>
                <th>Joined</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginated.map((u) => {
                const roleMeta = getRoleMeta(u.role);
                const isSelf = u.id === currentUser?.id;
                const isTargetSuperAdmin = u.role === ROLES.SUPER_ADMIN;
                const canModifyTarget = !isTargetSuperAdmin || isSuperAdminActor;
                const canDeactivate = !isSelf && canModifyTarget;
                const canDelete = !isSelf && !isTargetSuperAdmin && canModifyTarget;

                return (
                  <tr key={u.id}>
                    <td>
                      <div className={styles.userIdentity}>
                        <div
                          className={`${styles.avatar} ${
                            u.role === ROLES.CUSTOMER ? styles.avatarCustomer : ""
                          }`}
                          aria-hidden="true"
                        >
                          {getInitials(u.name, u.email)}
                        </div>
                        <div>
                          <div className={styles.userNameRow}>
                            <span className={styles.userName}>{u.name}</span>
                            {isSelf && <span className={styles.selfTag}>You</span>}
                          </div>
                          <div className={styles.cellSub}>ID #{u.id}</div>
                        </div>
                      </div>
                    </td>

                    <td>
                      <div className={styles.emailText}>{u.email}</div>
                      <div className={styles.cellSub}>{u.mobile || "No mobile added"}</div>
                    </td>

                    <td>
                      <span className={`${styles.roleBadge} ${roleMeta.cls}`}>
                        {roleMeta.label}
                      </span>
                    </td>

                    <td>
                      {u.is_active ? (
                        <span className={`${styles.statusBadge} ${styles.statusActive}`}>
                          <svg className={styles.badgeIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <polyline points="20 6 9 17 4 12" />
                          </svg>
                          <span>Active</span>
                        </span>
                      ) : (
                        <span className={`${styles.statusBadge} ${styles.statusDisabled}`}>
                          <svg className={styles.badgeIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <circle cx="12" cy="12" r="10" />
                            <line x1="4.93" y1="4.93" x2="19.07" y2="19.07" />
                          </svg>
                          <span>Disabled</span>
                        </span>
                      )}
                    </td>

                    <td>
                      <span className={styles.cellSub}>
                        {u.created_at ? formatDate(u.created_at) : "—"}
                      </span>
                    </td>

                    <td>
                      <div className={styles.actionRow}>
                        <button
                          type="button"
                          className={`${styles.actionBtn} ${styles.actionEdit}`}
                          onClick={() => openEditModal(u)}
                          disabled={!canModifyTarget}
                          title={
                            !canModifyTarget
                              ? "Only a Super Admin can edit a Super Admin account"
                              : `Edit ${u.name}`
                          }
                          aria-label={`Edit ${u.name}`}
                        >
                          Edit
                        </button>

                        {u.is_active ? (
                          <button
                            type="button"
                            className={`${styles.actionBtn} ${styles.actionDeactivate}`}
                            onClick={() =>
                              setConfirmState({ type: "deactivate", user: u })
                            }
                            disabled={!canDeactivate || togglingId === u.id}
                            title={
                              isSelf
                                ? "You cannot deactivate your own account"
                                : !canModifyTarget
                                ? "Only a Super Admin can deactivate a Super Admin account"
                                : `Deactivate ${u.name}`
                            }
                            aria-label={`Deactivate ${u.name}`}
                          >
                            Deactivate
                          </button>
                        ) : (
                          <button
                            type="button"
                            className={`${styles.actionBtn} ${styles.actionActivate}`}
                            onClick={() => handleActivateUser(u)}
                            disabled={!canModifyTarget || togglingId === u.id}
                            title={
                              !canModifyTarget
                                ? "Only a Super Admin can activate a Super Admin account"
                                : `Activate ${u.name}`
                            }
                            aria-label={`Activate ${u.name}`}
                          >
                            {togglingId === u.id ? "..." : "Activate"}
                          </button>
                        )}

                        <button
                          type="button"
                          className={`${styles.actionBtn} ${styles.actionDelete}`}
                          onClick={() => setConfirmState({ type: "delete", user: u })}
                          disabled={!canDelete}
                          title={
                            isSelf
                              ? "You cannot delete your own account"
                              : isTargetSuperAdmin
                              ? "Super Admin accounts are protected"
                              : `Delete ${u.name}`
                          }
                          aria-label={`Delete ${u.name}`}
                        >
                          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <polyline points="3 6 5 6 21 6" />
                            <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                            <path d="M10 11v6" />
                            <path d="M14 11v6" />
                            <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
                          </svg>
                          <span>Delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {totalPages > 1 && (
            <div className={styles.paginationBar} aria-label="Users table pagination">
              <div className={styles.paginationInfo}>
                Showing {rangeStart}–{rangeEnd} of {filtered.length}
              </div>
              <div className={styles.paginationBtns}>
                <button
                  type="button"
                  className={styles.pageBtn}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={safePage <= 1}
                >
                  Previous
                </button>
                {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pNum) => (
                  <button
                    key={pNum}
                    type="button"
                    className={`${styles.pageBtn} ${
                      pNum === safePage ? styles.pageBtnActive : ""
                    }`}
                    onClick={() => setPage(pNum)}
                    aria-current={pNum === safePage ? "page" : undefined}
                  >
                    {pNum}
                  </button>
                ))}
                <button
                  type="button"
                  className={styles.pageBtn}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={safePage >= totalPages}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <EmptyState
          title={hasFilters ? "No matching users found" : "No users found"}
          message={
            hasFilters
              ? "Try adjusting your search or role/status filters."
              : "Add your first staff member to start managing portal access."
          }
          action={
            hasFilters ? (
              <button type="button" className={styles.btnSecondary} onClick={clearFilters}>
                Clear filters
              </button>
            ) : (
              <button type="button" className={styles.btnPrimary} onClick={openAddModal}>
                + Add Employee
              </button>
            )
          }
        />
      )}

      {/* ── Add Employee Modal ───────────────────────────────────────────── */}
      {addOpen && (
        <div
          className={styles.overlay}
          onClick={() => !addSubmitting && setAddOpen(false)}
        >
          <div
            className={styles.modal}
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-employee-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className={styles.modalHeader}>
              <div>
                <h2 id="add-employee-title">Add Employee</h2>
                <div className={styles.modalSub}>
                  Create a staff account with role-based admin permissions
                </div>
              </div>
              <button
                type="button"
                className={styles.closeBtn}
                onClick={() => setAddOpen(false)}
                aria-label="Close Add Employee dialog"
                disabled={addSubmitting}
              >
                ✕
              </button>
            </div>

            <form className={styles.formBody} onSubmit={handleCreateEmployee} noValidate>
              {addErr && (
                <div className={styles.formAlert} role="alert">
                  {addErr}
                </div>
              )}

              <div className={styles.formGrid2}>
                <div className={styles.field}>
                  <label htmlFor="add-emp-name">Full Name *</label>
                  <input
                    id="add-emp-name"
                    type="text"
                    required
                    minLength={2}
                    maxLength={120}
                    value={addForm.name}
                    onChange={(e) => setAddForm({ ...addForm, name: e.target.value })}
                    placeholder="e.g. Priya Sharma"
                    disabled={addSubmitting}
                  />
                </div>
                <div className={styles.field}>
                  <label htmlFor="add-emp-role">Staff Role *</label>
                  <select
                    id="add-emp-role"
                    value={addForm.role}
                    onChange={(e) => setAddForm({ ...addForm, role: e.target.value })}
                    disabled={addSubmitting}
                  >
                    {creatableStaffRoles.map((r) => (
                      <option key={r} value={r}>
                        {formatRoleOption(r)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className={styles.formGrid2}>
                <div className={styles.field}>
                  <label htmlFor="add-emp-email">Work Email *</label>
                  <input
                    id="add-emp-email"
                    type="email"
                    required
                    value={addForm.email}
                    onChange={(e) => setAddForm({ ...addForm, email: e.target.value })}
                    placeholder="name@roamyvibes.com"
                    disabled={addSubmitting}
                  />
                </div>
                <div className={styles.field}>
                  <label htmlFor="add-emp-mobile">Mobile Number</label>
                  <input
                    id="add-emp-mobile"
                    type="tel"
                    maxLength={20}
                    value={addForm.mobile}
                    onChange={(e) => setAddForm({ ...addForm, mobile: e.target.value })}
                    placeholder="+91 98XXXXXXXX"
                    disabled={addSubmitting}
                  />
                </div>
              </div>

              <div className={styles.field}>
                <label htmlFor="add-emp-password">Temporary Password *</label>
                <input
                  id="add-emp-password"
                  type="password"
                  required
                  minLength={8}
                  value={addForm.password}
                  onChange={(e) => setAddForm({ ...addForm, password: e.target.value })}
                  placeholder="Minimum 8 characters"
                  disabled={addSubmitting}
                />
                <span className={styles.fieldHint}>
                  Minimum 8 characters. Stored securely hashed on the server.
                </span>
              </div>

              <div className={styles.formFooter}>
                <button
                  type="button"
                  className={styles.btnSecondary}
                  onClick={() => setAddOpen(false)}
                  disabled={addSubmitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={styles.btnPrimary}
                  disabled={addSubmitting}
                >
                  {addSubmitting ? "Creating..." : "Create Employee"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Edit User Modal ──────────────────────────────────────────────── */}
      {editTarget && (
        <div
          className={styles.overlay}
          onClick={() => !editSubmitting && setEditTarget(null)}
        >
          <div
            className={styles.modal}
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-user-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className={styles.modalHeader}>
              <div>
                <h2 id="edit-user-title">Edit User</h2>
                <div className={styles.modalSub}>
                  Update profile details and permissions for {editTarget.email}
                </div>
              </div>
              <button
                type="button"
                className={styles.closeBtn}
                onClick={() => setEditTarget(null)}
                aria-label="Close Edit User dialog"
                disabled={editSubmitting}
              >
                ✕
              </button>
            </div>

            <form className={styles.formBody} onSubmit={handleSaveEdit} noValidate>
              {editErr && (
                <div className={styles.formAlert} role="alert">
                  {editErr}
                </div>
              )}

              <div className={styles.formGrid2}>
                <div className={styles.field}>
                  <label htmlFor="edit-user-name">Full Name *</label>
                  <input
                    id="edit-user-name"
                    type="text"
                    required
                    minLength={2}
                    maxLength={120}
                    value={editForm.name}
                    onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                    disabled={editSubmitting}
                  />
                </div>
                <div className={styles.field}>
                  <label htmlFor="edit-user-role">Role</label>
                  <select
                    id="edit-user-role"
                    value={editForm.role}
                    onChange={(e) => setEditForm({ ...editForm, role: e.target.value })}
                    disabled={
                      editSubmitting ||
                      editTarget.id === currentUser?.id ||
                      (editTarget.role === ROLES.SUPER_ADMIN && !isSuperAdminActor)
                    }
                  >
                    {ALL_ROLE_OPTIONS.filter(
                      (r) =>
                        r !== ROLES.SUPER_ADMIN ||
                        isSuperAdminActor ||
                        editTarget.role === ROLES.SUPER_ADMIN
                    ).map((r) => (
                      <option key={r} value={r}>
                        {formatRoleOption(r)}
                      </option>
                    ))}
                  </select>
                  {editTarget.id === currentUser?.id && (
                    <span className={styles.fieldHint}>
                      Your own role cannot be changed here.
                    </span>
                  )}
                </div>
              </div>

              <div className={styles.formGrid2}>
                <div className={styles.field}>
                  <label htmlFor="edit-user-email">Email *</label>
                  <input
                    id="edit-user-email"
                    type="email"
                    required
                    value={editForm.email}
                    onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                    disabled={editSubmitting}
                  />
                </div>
                <div className={styles.field}>
                  <label htmlFor="edit-user-mobile">Mobile Number</label>
                  <input
                    id="edit-user-mobile"
                    type="tel"
                    maxLength={20}
                    value={editForm.mobile}
                    onChange={(e) => setEditForm({ ...editForm, mobile: e.target.value })}
                    placeholder="Optional"
                    disabled={editSubmitting}
                  />
                </div>
              </div>

              <div className={styles.formFooter}>
                <button
                  type="button"
                  className={styles.btnSecondary}
                  onClick={() => setEditTarget(null)}
                  disabled={editSubmitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={styles.btnPrimary}
                  disabled={editSubmitting}
                >
                  {editSubmitting ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Accessible Deactivate / Delete Confirmation Modal ────────────── */}
      {confirmState && (
        <div
          className={styles.overlay}
          onClick={() => !confirmSubmitting && setConfirmState(null)}
        >
          <div
            className={styles.confirmModal}
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="user-confirm-title"
            aria-describedby="user-confirm-desc"
            onClick={(e) => e.stopPropagation()}
          >
            <div className={styles.modalHeader}>
              <div>
                <h2 id="user-confirm-title">
                  {confirmState.type === "delete"
                    ? "Delete User Permanently?"
                    : "Deactivate User Account?"}
                </h2>
                <div className={styles.modalSub}>
                  {confirmState.type === "delete"
                    ? "Permanent removal cannot be undone"
                    : "Account access can be restored later"}
                </div>
              </div>
              <button
                type="button"
                className={styles.closeBtn}
                onClick={() => setConfirmState(null)}
                aria-label="Close confirmation dialog"
                disabled={confirmSubmitting}
              >
                ✕
              </button>
            </div>

            <div className={styles.confirmBody}>
              <p id="user-confirm-desc" style={{ margin: 0 }}>
                {confirmState.type === "delete"
                  ? "This permanently deletes the selected account. Users with existing booking or lead records cannot be deleted and should be deactivated instead."
                  : "Deactivating disables sign-in for this user while preserving all historical bookings and audit records."}
              </p>
              <div className={styles.targetCard}>
                <strong>{confirmState.user.name}</strong>
                <div className={styles.cellSub}>{confirmState.user.email}</div>
              </div>
            </div>

            <div className={styles.confirmFooter}>
              <button
                type="button"
                className={styles.btnSecondary}
                onClick={() => setConfirmState(null)}
                disabled={confirmSubmitting}
              >
                Cancel
              </button>
              {confirmState.type === "delete" ? (
                <button
                  type="button"
                  className={styles.btnDangerSolid}
                  onClick={handleConfirmAction}
                  disabled={confirmSubmitting}
                >
                  {confirmSubmitting ? "Deleting..." : "Confirm Delete"}
                </button>
              ) : (
                <button
                  type="button"
                  className={styles.btnWarningSolid}
                  onClick={handleConfirmAction}
                  disabled={confirmSubmitting}
                >
                  {confirmSubmitting ? "Deactivating..." : "Confirm Deactivate"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
