import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import styles from "./AdminTableActions.module.css";

/**
 * Shared 2x2 Super Admin Table Actions Grid + Mobile Compact Menu.
 * Row 1: View | Edit
 * Row 2: Deactivate/Unpublish (or Activate/Publish) | Delete
 */
export default function AdminTableActions({
  itemName = "item",
  viewTo = null,
  viewTarget = "_blank",
  onView = null,
  viewLabel = "View",
  onEdit,
  isPositiveToggle = false, // true => Activate / Publish (green), false => Deactivate / Unpublish (amber)
  toggleLabel,
  onToggleStatus,
  onDelete,
  busy = false,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const onDocClick = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    const onKey = (e) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", onDocClick);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      window.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  const toggleClass = isPositiveToggle ? styles.btnSuccess : styles.btnWarn;

  const renderViewControl = (inMenu = false) => {
    if (viewTo) {
      return (
        <Link
          to={viewTo}
          target={viewTarget}
          role={inMenu ? "menuitem" : undefined}
          className={`${styles.btnAction} ${styles.btnView}`}
          title={`View ${itemName}`}
          aria-label={`View ${itemName}`}
          onClick={() => inMenu && setMenuOpen(false)}
        >
          {viewLabel}
        </Link>
      );
    }
    return (
      <button
        type="button"
        role={inMenu ? "menuitem" : undefined}
        className={`${styles.btnAction} ${styles.btnView}`}
        disabled={busy}
        onClick={() => {
          if (inMenu) setMenuOpen(false);
          onView?.();
        }}
        title={`View ${itemName}`}
        aria-label={`View ${itemName}`}
      >
        {viewLabel}
      </button>
    );
  };

  return (
    <div className={styles.root} ref={wrapRef}>
      {/* Desktop & Tablet 2x2 Grid */}
      <div className={styles.grid}>
        {renderViewControl(false)}

        <button
          type="button"
          className={`${styles.btnAction} ${styles.btnEdit}`}
          disabled={busy}
          onClick={onEdit}
          title={`Edit ${itemName}`}
          aria-label={`Edit ${itemName}`}
        >
          Edit
        </button>

        <button
          type="button"
          className={`${styles.btnAction} ${toggleClass}`}
          disabled={busy}
          onClick={onToggleStatus}
          title={`${toggleLabel} ${itemName}`}
          aria-label={`${toggleLabel} ${itemName}`}
        >
          {busy ? "..." : toggleLabel}
        </button>

        <button
          type="button"
          className={`${styles.btnAction} ${styles.btnDanger}`}
          disabled={busy}
          onClick={onDelete}
          title={`Delete ${itemName}`}
          aria-label={`Delete ${itemName}`}
        >
          Delete
        </button>
      </div>

      {/* Mobile Compact Dropdown */}
      <div className={styles.mobileWrap}>
        <button
          type="button"
          className={styles.mobileTrigger}
          aria-expanded={menuOpen}
          aria-label={`Actions for ${itemName}`}
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          Actions ▾
        </button>
        {menuOpen && (
          <div className={styles.mobileMenu} role="menu">
            {renderViewControl(true)}
            <button
              type="button"
              role="menuitem"
              className={`${styles.btnAction} ${styles.btnEdit}`}
              disabled={busy}
              onClick={() => {
                setMenuOpen(false);
                onEdit?.();
              }}
            >
              Edit
            </button>
            <button
              type="button"
              role="menuitem"
              className={`${styles.btnAction} ${toggleClass}`}
              disabled={busy}
              onClick={() => {
                setMenuOpen(false);
                onToggleStatus?.();
              }}
            >
              {busy ? "Updating..." : toggleLabel}
            </button>
            <button
              type="button"
              role="menuitem"
              className={`${styles.btnAction} ${styles.btnDanger}`}
              disabled={busy}
              onClick={() => {
                setMenuOpen(false);
                onDelete?.();
              }}
            >
              Delete
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
