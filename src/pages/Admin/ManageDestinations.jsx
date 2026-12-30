import React, { useEffect, useState, useMemo, useRef } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  listAdminDestinations,
  createAdminDestination,
  updateAdminDestination,
  deleteAdminDestination,
} from "../../services/admin.service";
import { errorMessage } from "../../services/api";
import ImageUpload from "../../components/common/ImageUpload";
import AdminTableActions from "../../components/admin/AdminTableActions";
import Loader from "../../components/common/Loader";
import { DESTINATION_FALLBACK_IMAGE, resolveImageUrl } from "../../utils/helper";
import styles from "./ManageDestinations.module.css";

const EMPTY_DEST_FORM = {
  name: "",
  slug: "",
  type: "city",
  parent_id: null,
  description: "",
  image_url: "",
  sort_order: 0,
  is_active: true,
  status: "ACTIVE",
  is_coming_soon: false,
};

const DEST_TYPES = ["country", "continent", "zone", "state", "region", "city"];

function getTypeBadgeClass(type) {
  switch ((type || "").toLowerCase()) {
    case "country":
    case "continent":
      return styles.typeCountry;
    case "region":
    case "zone":
      return styles.typeRegion;
    case "state":
      return styles.typeState;
    case "city":
    default:
      return styles.typeCity;
  }
}

function formatChildCountLabel(children) {
  if (!children || children.length === 0) return "";
  const count = children.length;
  const firstType = (children[0]?.type || "child").toLowerCase();
  const pluralMap = {
    zone: count === 1 ? "zone" : "zones",
    state: count === 1 ? "state" : "states",
    city: count === 1 ? "city" : "cities",
    region: count === 1 ? "region" : "regions",
    country: count === 1 ? "country" : "countries",
    continent: count === 1 ? "continent" : "continents",
  };
  return `${count} ${pluralMap[firstType] || (count === 1 ? "child" : "children")}`;
}

export default function ManageDestinations() {
  const [searchParams, setSearchParams] = useSearchParams();
  const urlTypeFilter = searchParams.get("type") || "ALL";

  const [destinations, setDestinations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [typeFilter, setTypeFilter] = useState(urlTypeFilter.toUpperCase());
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [activeTab, setActiveTab] = useState("ALL"); // ALL | INDIA | INTERNATIONAL | NEEDS_ATTENTION
  const [drillParentId, setDrillParentId] = useState(null);
  const [attentionChip, setAttentionChip] = useState("ALL"); // ALL | MISSING_IMAGE | ZERO_PACKAGES | INACTIVE
  const [viewMode, setViewMode] = useState("table"); // table | tree
  const [expandedIds, setExpandedIds] = useState(() => new Set());
  const [brokenThumbIds, setBrokenThumbIds] = useState(() => new Set());
  const [previewDest, setPreviewDest] = useState(null);
  const [toast, setToast] = useState({ text: "", type: "" });
  const [mode, setMode] = useState(null); // null | "create" | "edit" | "view"
  const mediaSectionRef = useRef(null);
  const [activeItem, setActiveItem] = useState(null);
  const [form, setForm] = useState(EMPTY_DEST_FORM);
  const [saving, setSaving] = useState(false);
  const [alert, setAlert] = useState({ text: "", type: "" });
  const [modalError, setModalError] = useState("");
  const [nameTouched, setNameTouched] = useState(false);
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
  const [initialFormSnapshot, setInitialFormSnapshot] = useState(null);
  const [parentDropdownOpen, setParentDropdownOpen] = useState(false);
  const [parentSearch, setParentSearch] = useState("");
  const [thumbFailed, setThumbFailed] = useState(false);
  const parentComboRef = useRef(null);
  const modalRef = useRef(null);
  const previousFocusRef = useRef(null);

  const toSlug = (val) =>
    (val || "")
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");

  const isDirty = useMemo(() => {
    if (!initialFormSnapshot) return false;
    return JSON.stringify(form) !== JSON.stringify(initialFormSnapshot);
  }, [form, initialFormSnapshot]);

  const parentCandidates = useMemo(() => {
    const q = parentSearch.trim().toLowerCase();
    return destinations
      .filter((d) => !activeItem || d.id !== activeItem.id)
      .filter((d) => !q || d.name.toLowerCase().includes(q) || (d.type || "").toLowerCase().includes(q));
  }, [destinations, activeItem, parentSearch]);

  const selectedParentLabel = useMemo(() => {
    if (!form.parent_id) return "None (Top-level Root Destination)";
    const found = destinations.find((d) => Number(d.id) === Number(form.parent_id));
    return found ? `${found.name} (${found.type})` : `Parent #${form.parent_id}`;
  }, [destinations, form.parent_id]);

  useEffect(() => {
    if (!parentDropdownOpen) return undefined;
    const onOutside = (e) => {
      if (parentComboRef.current && !parentComboRef.current.contains(e.target)) {
        setParentDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, [parentDropdownOpen]);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [busyActionId, setBusyActionId] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Sync state if URL query parameter changes
  useEffect(() => {
    const qType = searchParams.get("type");
    if (qType) {
      setTypeFilter(qType.toUpperCase());
    }
  }, [searchParams]);

  // Lookup map for parent destination names & children
  const destById = useMemo(() => {
    const map = new Map();
    destinations.forEach((d) => map.set(d.id, d));
    return map;
  }, [destinations]);

  const childrenByParentId = useMemo(() => {
    const map = new Map();
    destinations.forEach((d) => {
      const key = d.parent_id ?? "root";
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(d);
    });
    map.forEach((list) => {
      list.sort((a, b) => (Number(a.sort_order) || 0) - (Number(b.sort_order) || 0) || a.id - b.id);
    });
    return map;
  }, [destinations]);

  const indiaRoot = useMemo(
    () => destinations.find((d) => d.slug === "india" && !d.parent_id) || destinations.find((d) => d.slug === "india") || null,
    [destinations]
  );

  const intlRoot = useMemo(
    () =>
      destinations.find((d) => d.slug === "international" && !d.parent_id) ||
      destinations.find((d) => d.slug === "international") ||
      null,
    [destinations]
  );

  const getRootAncestorSlug = (dest) => {
    let curr = dest;
    const seen = new Set();
    while (curr && curr.parent_id && destById.has(curr.parent_id) && !seen.has(curr.id)) {
      seen.add(curr.id);
      curr = destById.get(curr.parent_id);
    }
    return curr?.slug || "";
  };

  const { issuesById, attentionCounts } = useMemo(() => {
    const orderFreq = new Map();
    destinations.forEach((d) => {
      const key = `${d.parent_id ?? "root"}:${Number(d.sort_order) || 0}`;
      orderFreq.set(key, (orderFreq.get(key) || 0) + 1);
    });

    const map = new Map();
    const counts = {
      ALL: 0,
      MISSING_IMAGE: 0,
      ZERO_PACKAGES: 0,
      SHORT_DESC: 0,
      DUPLICATE_ORDER: 0,
      NO_PARENT: 0,
      INACTIVE: 0,
    };

    const allowedRoots = new Set(["india", "international", "cruises"]);
    destinations.forEach((d) => {
      const list = [];
      if (!resolveImageUrl(d.image_url) || brokenThumbIds.has(d.id)) {
        list.push({ key: "MISSING_IMAGE", label: "No Image", tone: "danger" });
        counts.MISSING_IMAGE += 1;
      }
      if ((d.package_count || 0) === 0 && !d.is_coming_soon) {
        list.push({ key: "ZERO_PACKAGES", label: "0 Packages", tone: "warn" });
        counts.ZERO_PACKAGES += 1;
      }
      const descLen = (d.description || "").trim().length;
      if (descLen < 20) {
        list.push({ key: "SHORT_DESC", label: "Short Desc", tone: "warn" });
        counts.SHORT_DESC += 1;
      }
      const orderKey = `${d.parent_id ?? "root"}:${Number(d.sort_order) || 0}`;
      if ((orderFreq.get(orderKey) || 0) >= 2) {
        list.push({ key: "DUPLICATE_ORDER", label: "Duplicate Order", tone: "info" });
        counts.DUPLICATE_ORDER += 1;
      }
      if (!d.parent_id && !allowedRoots.has((d.slug || "").toLowerCase())) {
        list.push({ key: "NO_PARENT", label: "No Parent", tone: "danger" });
        counts.NO_PARENT += 1;
      }
      if (d.status !== "ACTIVE" || !d.is_active) {
        list.push({ key: "INACTIVE", label: "Inactive", tone: "neutral" });
        counts.INACTIVE += 1;
      }
      if (list.length > 0) counts.ALL += 1;
      map.set(d.id, list);
    });

    return { issuesById: map, attentionCounts: counts };
  }, [destinations, brokenThumbIds]);

  const tabCounts = useMemo(() => {
    let india = 0;
    let intl = 0;
    destinations.forEach((d) => {
      const rootSlug = getRootAncestorSlug(d);
      if (rootSlug === "india" && d.id !== indiaRoot?.id) india += 1;
      if (rootSlug === "international" && d.id !== intlRoot?.id) intl += 1;
    });
    return {
      all: destinations.length,
      india,
      intl,
      attention: attentionCounts.ALL,
    };
  }, [destinations, destById, indiaRoot, intlRoot, attentionCounts]);

  const breadcrumbTrail = useMemo(() => {
    const trail = [];
    let curr = drillParentId ? destById.get(drillParentId) : null;
    const seen = new Set();
    while (curr && !seen.has(curr.id)) {
      seen.add(curr.id);
      trail.unshift(curr);
      curr = curr.parent_id ? destById.get(curr.parent_id) : null;
    }
    return trail;
  }, [drillParentId, destById]);

  const addContext = useMemo(() => {
    const parent = drillParentId ? destById.get(drillParentId) : null;
    if (parent) {
      const pType = (parent.type || "").toLowerCase();
      const rootSlug = getRootAncestorSlug(parent);
      if (parent.slug === "india") {
        return { label: "Add Zone", type: "zone", parent_id: parent.id };
      }
      if (parent.slug === "international") {
        return { label: "Add Region", type: "region", parent_id: parent.id };
      }
      if (pType === "zone") {
        return { label: "Add State", type: "state", parent_id: parent.id };
      }
      if (pType === "state") {
        return { label: "Add City", type: "city", parent_id: parent.id };
      }
      if (pType === "region" && rootSlug === "international") {
        return { label: "Add Country", type: "country", parent_id: parent.id };
      }
      if (pType === "country") {
        return { label: "Add City", type: "city", parent_id: parent.id };
      }
      return { label: "Add Child Destination", type: "city", parent_id: parent.id };
    }
    const defaultType =
      typeFilter === "REGION_ZONE" || typeFilter === "REGION"
        ? "region"
        : typeFilter === "ZONE"
        ? "zone"
        : typeFilter === "COUNTRY"
        ? "country"
        : typeFilter === "STATE"
        ? "state"
        : "city";
    return { label: "Add Destination", type: defaultType, parent_id: null };
  }, [drillParentId, destById, typeFilter]);

  const fetchDestinations = async () => {
    setLoading(true);
    try {
      const data = await listAdminDestinations();
      setDestinations(Array.isArray(data) ? data : []);
    } catch (err) {
      setAlert({ text: "Failed to load destinations: " + errorMessage(err), type: "error" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDestinations();
  }, []);

  const modalOpen = Boolean(mode || confirmDeleteId || previewDest);
  const parentDropdownOpenRef = useRef(parentDropdownOpen);
  parentDropdownOpenRef.current = parentDropdownOpen;

  // Close open dialogs on Escape + trap Tab focus inside active modal
  useEffect(() => {
    if (!modalOpen) return undefined;
    previousFocusRef.current = document.activeElement;

    const getFocusable = () => {
      if (!modalRef.current) return [];
      return Array.from(
        modalRef.current.querySelectorAll(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      ).filter((el) => el.offsetParent !== null);
    };

    const focusTimer = window.setTimeout(() => {
      const items = getFocusable();
      if (items.length > 0 && modalRef.current && !modalRef.current.contains(document.activeElement)) {
        items[0].focus();
      }
    }, 0);

    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        if (parentDropdownOpenRef.current) {
          e.stopPropagation();
          setParentDropdownOpen(false);
          return;
        }
        if (confirmDeleteId) setConfirmDeleteId(null);
        else if (previewDest) setPreviewDest(null);
        else closeModal();
        return;
      }

      if (e.key === "Tab" && modalRef.current) {
        const items = getFocusable();
        if (items.length === 0) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey) {
          if (document.activeElement === first || !modalRef.current.contains(document.activeElement)) {
            e.preventDefault();
            last.focus();
          }
        } else if (document.activeElement === last || !modalRef.current.contains(document.activeElement)) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", onKeyDown);
      if (previousFocusRef.current && typeof previousFocusRef.current.focus === "function") {
        previousFocusRef.current.focus();
      }
    };
  }, [modalOpen, confirmDeleteId]);

  const showAlert = (text, type = "success") => {
    setAlert({ text, type });
    setToast({ text, type });
  };

  useEffect(() => {
    if (!toast.text) return undefined;
    const t = window.setTimeout(() => setToast({ text: "", type: "" }), 4000);
    return () => window.clearTimeout(t);
  }, [toast]);

  const getFullPath = (dest) => {
    if (!dest) return "";
    const parts = [];
    let curr = dest;
    const seen = new Set();
    while (curr && !seen.has(curr.id)) {
      seen.add(curr.id);
      parts.unshift(curr.name);
      curr = curr.parent_id ? destById.get(curr.parent_id) : null;
    }
    return parts.join(" › ");
  };

  const filteredDestinations = useMemo(() => {
    const hasSearch = Boolean(searchTerm.trim());
    const base = (drillParentId !== null && !hasSearch)
      ? (childrenByParentId.get(drillParentId) || [])
      : destinations;

    const list = base.filter((d) => {
      const q = searchTerm.trim().toLowerCase();
      const matchesSearch =
        !q ||
        d.name.toLowerCase().includes(q) ||
        (d.slug && d.slug.toLowerCase().includes(q)) ||
        getFullPath(d).toLowerCase().includes(q);
      const matchesStatus =
        statusFilter === "ALL" ||
        (statusFilter === "ACTIVE" && d.status === "ACTIVE") ||
        (statusFilter === "INACTIVE" && d.status === "INACTIVE") ||
        (statusFilter === "COMING_SOON" && d.is_coming_soon);

      let matchesType = true;
      if (activeTab === "ALL" && drillParentId === null) {
        if (typeFilter === "REGION_ZONE") {
          matchesType = d.type === "region" || d.type === "zone";
        } else if (typeFilter !== "ALL") {
          matchesType = d.type?.toUpperCase() === typeFilter;
        }
      }

      let matchesAttention = true;
      if (activeTab === "NEEDS_ATTENTION") {
        const destIssues = issuesById.get(d.id) || [];
        if (attentionChip === "ALL") matchesAttention = destIssues.length > 0;
        else matchesAttention = destIssues.some((iss) => iss.key === attentionChip);
      }

      return matchesSearch && matchesStatus && matchesType && matchesAttention;
    });

    if (drillParentId !== null && !hasSearch) {
      return [...list].sort((a, b) => (Number(a.sort_order) || 0) - (Number(b.sort_order) || 0) || a.id - b.id);
    }
    return list;
  }, [destinations, childrenByParentId, issuesById, drillParentId, searchTerm, statusFilter, typeFilter, activeTab, attentionChip]);

  const treeRows = useMemo(() => {
    const roots =
      activeTab === "INDIA" && indiaRoot
        ? (childrenByParentId.get(indiaRoot.id) || [])
        : activeTab === "INTERNATIONAL" && intlRoot
          ? (childrenByParentId.get(intlRoot.id) || [])
          : (childrenByParentId.get("root") || []);

    const rows = [];
    const walk = (nodes, depth) => {
      nodes.forEach((node) => {
        rows.push({ dest: node, depth });
        const children = childrenByParentId.get(node.id) || [];
        if (children.length > 0 && expandedIds.has(node.id)) {
          walk(children, depth + 1);
        }
      });
    };
    walk(roots, 0);
    return rows;
  }, [activeTab, indiaRoot, intlRoot, childrenByParentId, expandedIds]);

  const toggleTreeExpand = (id) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSelectTab = (tab) => {
    setActiveTab(tab);
    setSearchTerm("");
    if (tab === "INDIA") {
      setDrillParentId(indiaRoot?.id ?? null);
    } else if (tab === "INTERNATIONAL") {
      setDrillParentId(intlRoot?.id ?? null);
    } else {
      setDrillParentId(null);
    }
  };

  const handleDrillDown = (dest) => {
    const rootSlug = getRootAncestorSlug(dest);
    if (rootSlug === "india") setActiveTab("INDIA");
    else if (rootSlug === "international") setActiveTab("INTERNATIONAL");
    else setActiveTab("ALL");
    setDrillParentId(dest.id);
  };

  const openCreate = () => {
    const nextForm = {
      ...EMPTY_DEST_FORM,
      type: addContext.type,
      parent_id: addContext.parent_id,
    };
    setForm(nextForm);
    setInitialFormSnapshot(nextForm);
    setNameTouched(false);
    setSlugManuallyEdited(false);
    setParentSearch("");
    setParentDropdownOpen(false);
    setThumbFailed(false);
    setModalError("");
    setMode("create");
    setAlert({ text: "", type: "" });
  };

  const openEdit = (dest) => {
    const nextForm = {
      name: dest.name || "",
      slug: dest.slug || "",
      type: dest.type || "city",
      parent_id: dest.parent_id || null,
      description: dest.description || "",
      image_url: dest.image_url || "",
      sort_order: dest.sort_order || 0,
      is_active: dest.is_active ?? true,
      status: dest.status || "ACTIVE",
      is_coming_soon: Boolean(dest.is_coming_soon),
    };
    setForm(nextForm);
    setInitialFormSnapshot(nextForm);
    setNameTouched(false);
    setSlugManuallyEdited(Boolean(dest.slug));
    setParentSearch("");
    setParentDropdownOpen(false);
    setThumbFailed(false);
    setActiveItem(dest);
    setModalError("");
    setMode("edit");
    setAlert({ text: "", type: "" });
  };

  const openView = (dest) => {
    setActiveItem(dest);
    setMode("view");
  };

  const closeModal = () => {
    setMode(null);
    setActiveItem(null);
    setModalError("");
    setParentDropdownOpen(false);
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    if (name === "name") {
      setNameTouched(true);
      setForm((prev) => ({
        ...prev,
        name: value,
        slug: !slugManuallyEdited ? toSlug(value) : prev.slug,
      }));
      return;
    }
    if (name === "slug") {
      setSlugManuallyEdited(Boolean(value.trim()));
    }
    if (name === "image_url") {
      setThumbFailed(false);
    }
    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleSubmit = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (saving) return;
    setNameTouched(true);

    if (!form.name || !form.name.trim()) {
      setModalError("Destination name is required.");
      return;
    }

    setSaving(true);
    setModalError("");
    try {
      const payload = {
        name: form.name.trim(),
        slug: form.slug?.trim() ? form.slug.trim() : undefined,
        type: (form.type || "city").toLowerCase(),
        parent_id: form.parent_id ? Number(form.parent_id) : null,
        description: form.description ? form.description.trim() : "",
        image_url: form.image_url ? form.image_url.trim() : "",
        sort_order: Number(form.sort_order) || 0,
        is_active: Boolean(form.is_active),
        status: form.is_active ? "ACTIVE" : "INACTIVE",
        is_coming_soon: Boolean(form.is_coming_soon),
      };

      if (mode === "create") {
        await createAdminDestination(payload);
        showAlert(`Destination '${payload.name}' created successfully!`, "success");
      } else {
        await updateAdminDestination(activeItem.id, payload);
        showAlert(`Destination '${payload.name}' updated successfully!`, "success");
      }
      closeModal();
      await fetchDestinations();
    } catch (err) {
      const msg = errorMessage(err);
      setModalError(msg);
      showAlert(msg, "error");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (dest) => {
    if (busyActionId === dest.id) return;
    setBusyActionId(dest.id);
    const newStatus = dest.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
    try {
      await updateAdminDestination(dest.id, {
        name: dest.name,
        slug: dest.slug,
        type: dest.type,
        parent_id: dest.parent_id,
        description: dest.description,
        image_url: dest.image_url,
        sort_order: dest.sort_order,
        is_active: newStatus === "ACTIVE",
        status: newStatus,
        is_coming_soon: dest.is_coming_soon,
      });
      showAlert(`Destination '${dest.name}' marked as ${newStatus}.`, "success");
      fetchDestinations();
    } catch (err) {
      const msg = err.response?.data?.error?.message || err.response?.data?.detail || err.message;
      showAlert(msg, "error");
    } finally {
      setBusyActionId(null);
    }
  };

  const handleDelete = async () => {
    if (!confirmDeleteId || deleting) return;
    setDeleting(true);
    try {
      await deleteAdminDestination(confirmDeleteId);
      showAlert("Destination deleted successfully.", "success");
      setConfirmDeleteId(null);
      fetchDestinations();
    } catch (err) {
      const msg = err.response?.data?.error?.message || err.response?.data?.detail || err.message;
      showAlert(msg, "error");
      setConfirmDeleteId(null);
    } finally {
      setDeleting(false);
    }
  };

  const destToDelete = destinations.find((d) => d.id === confirmDeleteId);
  const deleteLinkedChildren = destToDelete ? (childrenByParentId.get(destToDelete.id) || []) : [];
  const deleteLinkedChildrenCount = deleteLinkedChildren.length;
  const deleteLinkedPackagesCount = destToDelete?.package_count || 0;
  const deleteBlocked = deleteLinkedChildrenCount > 0 || deleteLinkedPackagesCount > 0;
  const viewParent = activeItem?.parent_id && destById.has(activeItem.parent_id)
    ? destById.get(activeItem.parent_id)
    : null;

  return (
    <div className={styles.pageWrap}>
      {/* Page Heading & Primary CTA */}
      <div className={styles.headerBar}>
        <div className={styles.titleArea}>
          <h1 className={styles.pageTitle}>Destination Management</h1>
          <p className={styles.subtitle}>
            Single source of truth for all continents, countries, regions, zones, states and travel cities.
          </p>
        </div>
        <div className={styles.headerActions}>
          <button type="button" className={styles.primaryBtn} onClick={openCreate}>
            <span aria-hidden="true">+</span>
            <span>{addContext.label}</span>
          </button>
        </div>
      </div>

      {/* Dual-Track Segmented Tabs */}
      <div className={styles.tabsRow} role="tablist" aria-label="Destination hierarchy views">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "ALL"}
          className={`${styles.tabBtn} ${activeTab === "ALL" ? styles.tabBtnActive : ""}`}
          onClick={() => handleSelectTab("ALL")}
        >
          <span>All</span>
          <span className={styles.tabCount}>{tabCounts.all}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "INDIA"}
          className={`${styles.tabBtn} ${activeTab === "INDIA" ? styles.tabBtnActive : ""}`}
          onClick={() => handleSelectTab("INDIA")}
        >
          <span>India</span>
          <span className={styles.tabCount}>{tabCounts.india}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "INTERNATIONAL"}
          className={`${styles.tabBtn} ${activeTab === "INTERNATIONAL" ? styles.tabBtnActive : ""}`}
          onClick={() => handleSelectTab("INTERNATIONAL")}
        >
          <span>International</span>
          <span className={styles.tabCount}>{tabCounts.intl}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "NEEDS_ATTENTION"}
          className={`${styles.tabBtn} ${activeTab === "NEEDS_ATTENTION" ? styles.tabBtnActive : ""}`}
          onClick={() => handleSelectTab("NEEDS_ATTENTION")}
        >
          <span>Needs Attention</span>
          <span className={`${styles.tabCount} ${tabCounts.attention > 0 ? styles.tabCountWarn : ""}`}>
            {tabCounts.attention}
          </span>
        </button>
      </div>

      {/* Needs Attention Quick Filter Chips */}
      {activeTab === "NEEDS_ATTENTION" && (
        <div className={styles.attentionChipsRow} role="group" aria-label="Filter destinations needing attention">
          {[
            { key: "ALL", label: "All Issues" },
            { key: "MISSING_IMAGE", label: "Missing Image" },
            { key: "ZERO_PACKAGES", label: "0 Packages" },
            { key: "SHORT_DESC", label: "Short Desc" },
            { key: "DUPLICATE_ORDER", label: "Duplicate Order" },
            { key: "NO_PARENT", label: "No Parent" },
            { key: "INACTIVE", label: "Inactive" },
          ].map((chip) => {
            const count = attentionCounts[chip.key] ?? 0;
            return (
              <button
                key={chip.key}
                type="button"
                className={`${styles.attentionChip} ${attentionChip === chip.key ? styles.attentionChipActive : ""} ${
                  count === 0 && chip.key !== "ALL" ? styles.attentionChipMuted : ""
                }`}
                onClick={() => setAttentionChip(chip.key)}
              >
                <span>{chip.label}</span>
                <span className={styles.attentionChipCount}>{count}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Clickable Breadcrumb Trail */}
      {drillParentId !== null && breadcrumbTrail.length > 0 && (
        <nav className={styles.breadcrumbBar} aria-label="Destination hierarchy breadcrumb">
          <button
            type="button"
            className={styles.breadcrumbLink}
            onClick={() => handleSelectTab("ALL")}
          >
            All Destinations
          </button>
          {breadcrumbTrail.map((seg, idx) => {
            const isLast = idx === breadcrumbTrail.length - 1;
            return (
              <React.Fragment key={seg.id}>
                <span className={styles.breadcrumbSep} aria-hidden="true">&rsaquo;</span>
                {isLast ? (
                  <span className={styles.breadcrumbCurrent}>{seg.name}</span>
                ) : (
                  <button
                    type="button"
                    className={styles.breadcrumbLink}
                    onClick={() => handleDrillDown(seg)}
                  >
                    {seg.name}
                  </button>
                )}
              </React.Fragment>
            );
          })}
        </nav>
      )}

      {/* Balanced Search & Filters Bar */}
      <div className={styles.toolbarCard}>
        <div className={styles.filtersGroup}>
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
              type="text"
              className={styles.searchInput}
              placeholder="Search destination, region or slug..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              aria-label="Search destinations"
            />
            {searchTerm && (
              <button
                type="button"
                className={styles.clearSearchBtn}
                onClick={() => setSearchTerm("")}
                aria-label="Clear search"
              >
                ✕
              </button>
            )}
          </div>

          <select
            className={styles.filterSelect}
            value={typeFilter}
            aria-label="Filter by destination type"
            onChange={(e) => {
              setTypeFilter(e.target.value);
              setSearchParams(e.target.value === "ALL" ? {} : { type: e.target.value.toLowerCase() });
            }}
          >
            <option value="ALL">All Types</option>
            <option value="REGION_ZONE">Regions &amp; Zones</option>
            <option value="COUNTRY">Countries</option>
            <option value="CONTINENT">Continents</option>
            <option value="REGION">Regions</option>
            <option value="ZONE">Zones</option>
            <option value="STATE">States</option>
            <option value="CITY">Cities</option>
          </select>

          <select
            className={styles.filterSelect}
            value={statusFilter}
            aria-label="Filter by destination status"
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="ALL">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
            <option value="COMING_SOON">Coming Soon</option>
          </select>

          <div className={styles.viewToggle} role="group" aria-label="View mode">
            <button
              type="button"
              className={`${styles.viewToggleBtn} ${viewMode === "table" ? styles.viewToggleBtnActive : ""}`}
              onClick={() => setViewMode("table")}
            >
              Table View
            </button>
            <button
              type="button"
              className={`${styles.viewToggleBtn} ${viewMode === "tree" ? styles.viewToggleBtnActive : ""}`}
              onClick={() => setViewMode("tree")}
            >
              Tree View
            </button>
          </div>

          {viewMode === "tree" && activeTab !== "NEEDS_ATTENTION" && !searchTerm.trim() && (
            <button
              type="button"
              className={styles.treeExpandAllBtn}
              onClick={() => {
                const allParentIds = destinations
                  .filter((d) => (childrenByParentId.get(d.id) || []).length > 0)
                  .map((d) => d.id);
                const allExpanded = allParentIds.length > 0 && allParentIds.every((id) => expandedIds.has(id));
                setExpandedIds(allExpanded ? new Set() : new Set(allParentIds));
              }}
            >
              {destinations.some((d) => (childrenByParentId.get(d.id) || []).length > 0 && !expandedIds.has(d.id))
                ? "Expand All"
                : "Collapse All"}
            </button>
          )}
        </div>

        {!loading && (
          <div className={styles.resultSummary}>
            Showing {viewMode === "tree" && activeTab !== "NEEDS_ATTENTION" && !searchTerm.trim() ? treeRows.length : filteredDestinations.length} of {destinations.length}
          </div>
        )}
      </div>

      {/* Alert message */}
      {alert.text && (
        <div className={`${styles.alert} ${alert.type === "error" ? styles.alertError : styles.alertSuccess}`} role="status">
          <span>{alert.text}</span>
          <button type="button" className={styles.alertClose} onClick={() => setAlert({ text: "", type: "" })} aria-label="Dismiss alert">
            ✕
          </button>
        </div>
      )}

      {/* Table */}
      {loading ? (
        <Loader />
      ) : (
        <div className={styles.tableCard}>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Image</th>
                  <th>Destination Name</th>
                  <th>Parent</th>
                  <th>Type</th>
                  <th style={{ textAlign: "center" }}>Packages</th>
                  <th style={{ textAlign: "center" }}>Order</th>
                  <th>Status</th>
                  <th className={styles.actionsHeader}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {(viewMode === "tree" && activeTab !== "NEEDS_ATTENTION" && !searchTerm.trim() ? treeRows.length === 0 : filteredDestinations.length === 0) ? (
                  <tr>
                    <td colSpan="8" className={styles.empty}>
                      <div className={styles.emptyIcon} aria-hidden="true">📍</div>
                      <p className={styles.emptyTitle}>No destinations found</p>
                      <p className={styles.subtitle}>No destinations match your current search or filter criteria.</p>
                    </td>
                  </tr>
                ) : (
                  (viewMode === "tree" && activeTab !== "NEEDS_ATTENTION" && !searchTerm.trim()
                    ? treeRows
                    : filteredDestinations.map((dest) => ({ dest, depth: 0 }))
                  ).map(({ dest, depth }) => {
                    const directChildren = childrenByParentId.get(dest.id) || [];
                    const childCountLabel = formatChildCountLabel(directChildren);
                    const isTree = viewMode === "tree" && activeTab !== "NEEDS_ATTENTION" && !searchTerm.trim();
                    const isExpanded = expandedIds.has(dest.id);
                    const fullPath = getFullPath(dest);
                    const showFullPath = Boolean(searchTerm.trim()) || activeTab === "NEEDS_ATTENTION" || (activeTab === "ALL" && drillParentId === null && dest.parent_id);

                    return (
                    <tr
                      key={dest.id}
                      className={
                        isTree
                          ? `${depth > 0 ? styles.treeRowChild : ""} ${
                              isExpanded && directChildren.length > 0 ? styles.treeRowExpanded : ""
                            } ${styles.treeRowHover}`
                          : undefined
                      }
                    >
                      <td>
                        <button
                          type="button"
                          className={styles.thumbPreviewBtn}
                          onClick={() => setPreviewDest(dest)}
                          title={`Preview ${dest.name} image`}
                          aria-label={`Preview ${dest.name} image`}
                        >
                          <img
                            src={resolveImageUrl(dest.image_url) || DESTINATION_FALLBACK_IMAGE}
                            alt={dest.name}
                            className={styles.thumb}
                            onError={(e) => {
                              setBrokenThumbIds((prev) => {
                                if (prev.has(dest.id)) return prev;
                                const next = new Set(prev);
                                next.add(dest.id);
                                return next;
                              });
                              if (e.target.src !== DESTINATION_FALLBACK_IMAGE) {
                                e.target.src = DESTINATION_FALLBACK_IMAGE;
                              }
                            }}
                          />
                        </button>
                      </td>
                      <td className={styles.identityCell}>
                        <div
                          className={styles.nameWithDrillRow}
                          style={isTree && depth > 0 ? { paddingLeft: depth * 22 } : undefined}
                        >
                          {isTree && depth > 0 && (
                            <span className={styles.treeIndentGuide} aria-hidden="true" />
                          )}
                          {isTree && directChildren.length > 0 && (
                            <button
                              type="button"
                              className={`${styles.treeChevronBtn} ${isExpanded ? styles.treeChevronBtnExpanded : ""}`}
                              onClick={() => toggleTreeExpand(dest.id)}
                              aria-expanded={isExpanded}
                              aria-label={`${isExpanded ? "Collapse" : "Expand"} ${dest.name}`}
                            >
                              <svg
                                className={styles.treeChevronSvg}
                                width="14"
                                height="14"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2.5"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true"
                              >
                                <path d="m9 18 6-6-6-6" />
                              </svg>
                            </button>
                          )}
                          {directChildren.length > 0 ? (
                            <button
                              type="button"
                              className={styles.drillNameBtn}
                              onClick={() => (isTree ? toggleTreeExpand(dest.id) : handleDrillDown(dest))}
                              title={isTree ? `Toggle ${dest.name} children` : `Drill down into ${dest.name}`}
                            >
                              {dest.name}
                            </button>
                          ) : (
                            <span className={styles.mainName}>{dest.name}</span>
                          )}
                          {childCountLabel && (
                            <button
                              type="button"
                              className={styles.childCountBadge}
                              onClick={() => (isTree ? toggleTreeExpand(dest.id) : handleDrillDown(dest))}
                              title={`View ${childCountLabel} under ${dest.name}`}
                            >
                              {childCountLabel} &rsaquo;
                            </button>
                          )}
                          <code className={styles.slugInline} title={dest.slug}>{dest.slug}</code>
                        </div>
                        {showFullPath ? (
                          <div className={styles.fullPathSub} title={fullPath}>
                            {fullPath}
                          </div>
                        ) : dest.description ? (
                          <div className={styles.subText} title={dest.description}>
                            {dest.description}
                          </div>
                        ) : null}
                        {activeTab === "NEEDS_ATTENTION" && (issuesById.get(dest.id)?.length || 0) > 0 && (
                          <div className={styles.issuePillsRow}>
                            {issuesById.get(dest.id).map((iss) => (
                              <span
                                key={iss.key}
                                className={`${styles.issuePill} ${
                                  iss.tone === "danger"
                                    ? styles.issueDanger
                                    : iss.tone === "warn"
                                      ? styles.issueWarn
                                      : iss.tone === "info"
                                        ? styles.issueInfo
                                        : styles.issueNeutral
                                }`}
                              >
                                {iss.label}
                              </span>
                            ))}
                          </div>
                        )}
                      </td>
                      <td className={styles.parentCell}>
                        {dest.parent_id && destById.has(dest.parent_id) ? (
                          <span className={styles.parentName}>
                            {destById.get(dest.parent_id).name}
                            <span className={styles.parentType}>
                              ({destById.get(dest.parent_id).type})
                            </span>
                          </span>
                        ) : (
                          <span className={styles.rootLabel}>— Root —</span>
                        )}
                      </td>
                      <td style={{ whiteSpace: "nowrap" }}>
                        <span className={`${styles.typeBadge} ${getTypeBadgeClass(dest.type)}`}>
                          <span className={styles.typeDot} aria-hidden="true" />
                          <span>{dest.type}</span>
                        </span>
                      </td>
                      <td className={styles.pkgMetric} style={{ textAlign: "center" }}>
                        {dest.package_count > 0 ? (
                          <Link
                            to={`/admin/packages?destination_id=${dest.id}`}
                            className={styles.pkgLink}
                            title={`View packages for ${dest.name}`}
                          >
                            <strong>{dest.package_count}</strong> pkg(s)
                          </Link>
                        ) : (
                          <span><strong>0</strong> pkg(s)</span>
                        )}
                      </td>
                      <td style={{ textAlign: "center" }}>
                        <span className={styles.orderNum}>{dest.sort_order}</span>
                      </td>
                      <td>
                        <span
                          className={`${styles.statusBadge} ${
                            dest.is_coming_soon
                              ? styles.comingSoonBadge
                              : dest.status === "ACTIVE"
                              ? styles.activeBadge
                              : styles.inactiveBadge
                          }`}
                        >
                          <span aria-hidden="true">
                            {dest.is_coming_soon ? "◷" : dest.status === "ACTIVE" ? "●" : "○"}
                          </span>
                          <span>{dest.is_coming_soon ? "Coming Soon" : dest.status}</span>
                        </span>
                      </td>
                      <td className={styles.actionsCell}>
                        <AdminTableActions
                          itemName={dest.name}
                          onView={() => openView(dest)}
                          onEdit={() => openEdit(dest)}
                          isPositiveToggle={dest.status !== "ACTIVE"}
                          toggleLabel={dest.status === "ACTIVE" ? "Deactivate" : "Activate"}
                          onToggleStatus={() => handleToggleStatus(dest)}
                          onDelete={() => setConfirmDeleteId(dest.id)}
                          busy={busyActionId === dest.id}
                        />
                      </td>
                    </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Right-Side Slide-Over Drawer (Create / Edit) */}
      {(mode === "create" || mode === "edit") && (
        <div className={styles.drawerOverlay} onClick={closeModal} role="presentation">
          <div
            ref={modalRef}
            className={styles.drawerPanel}
            role="dialog"
            aria-modal="true"
            aria-labelledby="dest-modal-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className={`${styles.modalHeader} ${styles.saasModalHeader}`}>
              <div className={styles.saasHeaderLeft}>
                <img
                  src={thumbFailed ? DESTINATION_FALLBACK_IMAGE : resolveImageUrl(form.image_url) || DESTINATION_FALLBACK_IMAGE}
                  alt={form.name || "Destination"}
                  className={styles.saasHeaderThumb}
                  onError={() => setThumbFailed(true)}
                />
                <div className={styles.saasHeaderMeta}>
                  <div className={styles.saasTitleRow}>
                    <h2 id="dest-modal-title">
                      {mode === "create" ? "Create destination" : "Edit destination"}
                    </h2>
                    <span className={`${styles.typeBadge} ${getTypeBadgeClass(form.type)}`}>
                      {(form.type || "city").toUpperCase()}
                    </span>
                    {isDirty && (
                      <span className={styles.unsavedPill} title="Unsaved changes">
                        <span className={styles.unsavedDot} aria-hidden="true" />
                        Unsaved
                      </span>
                    )}
                  </div>
                  <span className={styles.saasHeaderSub}>
                    {form.name?.trim() || "Configure destination media, hierarchy, and visibility"}
                  </span>
                </div>
              </div>
              <button type="button" className={styles.closeBtn} onClick={closeModal} aria-label="Close modal">
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className={styles.saasFormShell}>
              <div className={styles.saasModalBody}>
                {modalError && (
                  <div className={`${styles.alert} ${styles.alertError}`} style={{ marginBottom: "1rem" }}>
                    <span>{modalError}</span>
                    <button type="button" className={styles.alertClose} onClick={() => setModalError("")}>✕</button>
                  </div>
                )}

                {/* SECTION 1: MEDIA */}
                <section ref={mediaSectionRef} className={styles.saasSection}>
                  <h3 className={styles.sectionEyebrow}>Media</h3>
                  <ImageUpload
                    label="Destination Image"
                    folder="destinations"
                    value={form.image_url}
                    onChange={(url) => {
                      setThumbFailed(false);
                      setForm((prev) => ({ ...prev, image_url: url }));
                    }}
                    fallback={DESTINATION_FALLBACK_IMAGE}
                    helpText="JPG, PNG or WEBP under 5 MB. Appears in MegaMenu & Destination cards."
                  />
                </section>

                {/* SECTION 2: BASICS */}
                <section className={styles.saasSection}>
                  <h3 className={styles.sectionEyebrow}>Basics</h3>
                  <div className={styles.grid2}>
                    <div className={styles.field}>
                      <label htmlFor="dest-name-input">Destination Name *</label>
                      <input
                        id="dest-name-input"
                        type="text"
                        name="name"
                        value={form.name}
                        onChange={handleChange}
                        onBlur={() => setNameTouched(true)}
                        placeholder="e.g. Kerala, Bali, Kashmir"
                        required
                        className={`${styles.input} ${
                          nameTouched && !form.name.trim() ? styles.inputInvalid : ""
                        }`}
                      />
                      {nameTouched && !form.name.trim() && (
                        <span className={styles.fieldError}>Destination name is required.</span>
                      )}
                    </div>
                    <div className={styles.field}>
                      <label htmlFor="dest-slug-input">Slug (URL identifier)</label>
                      <input
                        id="dest-slug-input"
                        type="text"
                        name="slug"
                        value={form.slug}
                        onChange={handleChange}
                        placeholder="Auto-generated if left blank"
                        className={`${styles.input} ${styles.slugInput}`}
                      />
                    </div>
                  </div>

                  <div className={styles.grid2}>
                    <div className={styles.field}>
                      <label htmlFor="dest-type-select">Destination Type *</label>
                      <select
                        id="dest-type-select"
                        name="type"
                        value={form.type}
                        onChange={handleChange}
                        className={styles.select}
                      >
                        {DEST_TYPES.map((t) => (
                          <option key={t} value={t}>{t.toUpperCase()}</option>
                        ))}
                      </select>
                    </div>

                    <div className={styles.field} ref={parentComboRef}>
                      <label htmlFor="dest-parent-trigger">Parent Destination (Hierarchy)</label>
                      <div className={styles.comboWrap}>
                        <button
                          id="dest-parent-trigger"
                          type="button"
                          className={styles.comboTrigger}
                          aria-expanded={parentDropdownOpen}
                          aria-haspopup="listbox"
                          onClick={() => setParentDropdownOpen((prev) => !prev)}
                        >
                          <span className={styles.comboTriggerText}>{selectedParentLabel}</span>
                          <span aria-hidden="true" className={styles.comboCaret}>▾</span>
                        </button>

                        {parentDropdownOpen && (
                          <div className={styles.comboMenu} role="listbox" aria-label="Parent destination options">
                            <input
                              type="text"
                              className={styles.comboSearch}
                              placeholder="Search parent destination..."
                              aria-label="Search parent destination"
                              value={parentSearch}
                              onChange={(e) => setParentSearch(e.target.value)}
                              autoFocus
                            />
                            <div className={styles.comboList}>
                              <button
                                type="button"
                                role="option"
                                aria-selected={!form.parent_id}
                                className={`${styles.comboOption} ${!form.parent_id ? styles.comboOptionActive : ""}`}
                                onClick={() => {
                                  setForm((prev) => ({ ...prev, parent_id: null }));
                                  setParentDropdownOpen(false);
                                }}
                              >
                                None (Top-level Root Destination)
                              </button>
                              {parentCandidates.map((d) => (
                                <button
                                  key={d.id}
                                  type="button"
                                  role="option"
                                  aria-selected={Number(form.parent_id) === Number(d.id)}
                                  className={`${styles.comboOption} ${
                                    Number(form.parent_id) === Number(d.id) ? styles.comboOptionActive : ""
                                  }`}
                                  onClick={() => {
                                    setForm((prev) => ({ ...prev, parent_id: d.id }));
                                    setParentDropdownOpen(false);
                                  }}
                                >
                                  <span>{d.name}</span>
                                  <span className={styles.comboOptionType}>{d.type}</span>
                                </button>
                              ))}
                              {parentCandidates.length === 0 && (
                                <div className={styles.comboEmpty}>No matching destinations</div>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </section>

                {/* SECTION 3: DETAILS */}
                <section className={styles.saasSection}>
                  <h3 className={styles.sectionEyebrow}>Details</h3>
                  <div className={styles.field}>
                    <div className={styles.labelWithCounter}>
                      <label htmlFor="dest-desc-input">Description</label>
                      <span className={styles.charCounter}>
                        {(form.description || "").length} / 500
                      </span>
                    </div>
                    <textarea
                      id="dest-desc-input"
                      name="description"
                      value={form.description}
                      onChange={handleChange}
                      maxLength={500}
                      placeholder="Highlights, overview and travel appeal..."
                      className={styles.textarea}
                      rows={3}
                    />
                  </div>

                  <div className={styles.grid2}>
                    <div className={styles.field}>
                      <label htmlFor="dest-sort-input">Display Sort Order</label>
                      <div className={styles.stepperWrap}>
                        <button
                          type="button"
                          className={styles.stepperBtn}
                          aria-label="Decrease sort order"
                          onClick={() =>
                            setForm((prev) => ({
                              ...prev,
                              sort_order: Math.max(0, (Number(prev.sort_order) || 0) - 1),
                            }))
                          }
                        >
                          −
                        </button>
                        <input
                          id="dest-sort-input"
                          type="number"
                          name="sort_order"
                          value={form.sort_order}
                          onChange={handleChange}
                          className={`${styles.input} ${styles.stepperInput}`}
                        />
                        <button
                          type="button"
                          className={styles.stepperBtn}
                          aria-label="Increase sort order"
                          onClick={() =>
                            setForm((prev) => ({
                              ...prev,
                              sort_order: (Number(prev.sort_order) || 0) + 1,
                            }))
                          }
                        >
                          +
                        </button>
                      </div>
                    </div>
                  </div>
                </section>

                {/* SECTION 4: VISIBILITY */}
                <section className={`${styles.saasSection} ${styles.saasSectionLast}`}>
                  <h3 className={styles.sectionEyebrow}>Visibility</h3>
                  <div className={styles.visibilityStack}>
                    <div className={styles.switchRow}>
                      <div className={styles.switchTextCol}>
                        <span className={styles.switchTitle}>Active in Public Directory</span>
                        <span className={styles.switchHint}>
                          Controls whether this destination appears in public navigation and listings.
                        </span>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={Boolean(form.is_active)}
                        aria-label="Active in Public Directory"
                        className={`${styles.iosSwitch} ${form.is_active ? styles.iosSwitchOn : ""}`}
                        onClick={() =>
                          setForm((prev) => ({ ...prev, is_active: !prev.is_active }))
                        }
                      >
                        <span className={styles.iosSwitchKnob} aria-hidden="true" />
                      </button>
                    </div>

                    <div className={styles.switchRow}>
                      <div className={styles.switchTextCol}>
                        <span className={styles.switchTitle}>Mark as &quot;Coming Soon&quot;</span>
                        <span className={styles.switchHint}>
                          Displays a &quot;Coming soon&quot; badge on public destination cards instead of package counts.
                        </span>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={Boolean(form.is_coming_soon)}
                        aria-label='Mark as "Coming Soon"'
                        className={`${styles.iosSwitch} ${form.is_coming_soon ? styles.iosSwitchOn : ""}`}
                        onClick={() =>
                          setForm((prev) => ({ ...prev, is_coming_soon: !prev.is_coming_soon }))
                        }
                      >
                        <span className={styles.iosSwitchKnob} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </section>
              </div>

              {/* STICKY FOOTER */}
              <div className={styles.saasModalFooter}>
                <span className={styles.footerMeta}>
                  {mode === "edit" && activeItem?.updated_at
                    ? `Last updated ${new Date(activeItem.updated_at).toLocaleDateString()}`
                    : mode === "edit"
                    ? `ID #${activeItem?.id || ""}`
                    : "New destination"}
                </span>
                <div className={styles.footerActions}>
                  <button type="button" className={styles.ghostBtn} onClick={closeModal} disabled={saving}>
                    Cancel
                  </button>
                  <button type="submit" className={styles.primaryBtn} disabled={saving}>
                    {saving && <span className={styles.btnSpinner} aria-hidden="true" />}
                    <span>{saving ? "Saving..." : mode === "create" ? "Create Destination" : "Save Changes"}</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal (View Details) */}
      {mode === "view" && activeItem && (
        <div className={styles.modalOverlay} onClick={closeModal} role="presentation">
          <div className={styles.modal} role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h2>Destination Details</h2>
              <button type="button" className={styles.closeBtn} onClick={closeModal} aria-label="Close details">
                ✕
              </button>
            </div>
            <div className={styles.form}>
              <div className={styles.viewHeroWrap}>
                <img
                  src={resolveImageUrl(activeItem.image_url) || DESTINATION_FALLBACK_IMAGE}
                  alt={activeItem.name}
                  className={styles.viewHeroImg}
                  onError={(e) => {
                    if (e.target.src !== DESTINATION_FALLBACK_IMAGE) {
                      e.target.src = DESTINATION_FALLBACK_IMAGE;
                    }
                  }}
                />
              </div>

              <div className={styles.viewTitleRow}>
                <h3 className={styles.viewTitle}>{activeItem.name}</h3>
                <span
                  className={`${styles.statusBadge} ${
                    activeItem.is_coming_soon
                      ? styles.comingSoonBadge
                      : activeItem.status === "ACTIVE"
                      ? styles.activeBadge
                      : styles.inactiveBadge
                  }`}
                >
                  <span aria-hidden="true">
                    {activeItem.is_coming_soon ? "◷" : activeItem.status === "ACTIVE" ? "●" : "○"}
                  </span>
                  <span>{activeItem.is_coming_soon ? "Coming Soon" : activeItem.status}</span>
                </span>
              </div>

              <p className={styles.viewDescription}>
                {activeItem.description || "No description provided."}
              </p>

              <div className={styles.detailMetaGrid}>
                <div className={styles.detailMetaCard}>
                  <span className={styles.detailMetaLabel}>Slug</span>
                  <span className={styles.detailMetaValue}>
                    <code className={styles.slugCode} style={{ maxWidth: "100%" }}>{activeItem.slug}</code>
                  </span>
                </div>
                <div className={styles.detailMetaCard}>
                  <span className={styles.detailMetaLabel}>Type</span>
                  <div className={styles.detailMetaValue}>
                    <span className={`${styles.typeBadge} ${getTypeBadgeClass(activeItem.type)}`}>
                      <span className={styles.typeDot} aria-hidden="true" />
                      <span>{activeItem.type}</span>
                    </span>
                  </div>
                </div>
                <div className={styles.detailMetaCard}>
                  <span className={styles.detailMetaLabel}>Parent Hierarchy</span>
                  <span className={styles.detailMetaValue}>
                    {viewParent ? `${viewParent.name} (${viewParent.type})` : "Root Destination"}
                  </span>
                </div>
                <div className={styles.detailMetaCard}>
                  <span className={styles.detailMetaLabel}>Packages Linked</span>
                  <span className={styles.detailMetaValue}>{activeItem.package_count || 0}</span>
                </div>
                <div className={styles.detailMetaCard}>
                  <span className={styles.detailMetaLabel}>Display Order</span>
                  <span className={styles.detailMetaValue}>{activeItem.sort_order}</span>
                </div>
                <div className={styles.detailMetaCard}>
                  <span className={styles.detailMetaLabel}>Coming Soon</span>
                  <span className={styles.detailMetaValue}>{activeItem.is_coming_soon ? "Yes" : "No"}</span>
                </div>
              </div>

              <div className={styles.formActions}>
                <Link to={`/destinations/${activeItem.slug}`} className={styles.primaryBtn} style={{ textDecoration: "none" }} target="_blank">
                  Open Public Page ↗
                </Link>
                <button type="button" className={styles.btnAction} onClick={closeModal}>
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation / Safe Guard Modal */}
      {confirmDeleteId && destToDelete && (
        <div className={styles.modalOverlay} onClick={() => setConfirmDeleteId(null)} role="presentation">
          <div ref={modalRef} className={styles.confirmModal} role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <div className={styles.confirmIcon} aria-hidden="true">⚠️</div>
            <h3>{deleteBlocked ? "Cannot Delete Destination" : "Delete Destination?"}</h3>
            {deleteBlocked ? (
              <p>
                <strong>{destToDelete.name}</strong> has{" "}
                {deleteLinkedChildrenCount > 0 && (
                  <>
                    <strong>{formatChildCountLabel(deleteLinkedChildren)}</strong>
                    {deleteLinkedPackagesCount > 0 ? " and " : ""}
                  </>
                )}
                {deleteLinkedPackagesCount > 0 && (
                  <strong>{deleteLinkedPackagesCount} package{deleteLinkedPackagesCount === 1 ? "" : "s"}</strong>
                )}{" "}
                linked. Please reassign or deactivate instead.
              </p>
            ) : (
              <p>
                Are you sure you want to delete <strong>{destToDelete.name}</strong>? This action cannot be undone.
              </p>
            )}
            <div className={styles.confirmActions}>
              <button
                type="button"
                className={styles.btnAction}
                disabled={deleting}
                onClick={() => setConfirmDeleteId(null)}
              >
                {deleteBlocked ? "Close" : "Cancel"}
              </button>
              {deleteBlocked ? (
                destToDelete.status === "ACTIVE" && (
                  <button
                    type="button"
                    className={styles.primaryBtn}
                    disabled={busyActionId === destToDelete.id}
                    onClick={async () => {
                      await handleToggleStatus(destToDelete);
                      setConfirmDeleteId(null);
                    }}
                  >
                    Deactivate Instead
                  </button>
                )
              ) : (
                <button
                  type="button"
                  className={`${styles.btnAction} ${styles.btnDangerSolid}`}
                  disabled={deleting}
                  onClick={handleDelete}
                >
                  {deleting ? "Deleting..." : "Yes, Delete Destination"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
      {/* Image Quick Preview Lightbox */}
      {previewDest && (
        <div className={styles.modalOverlay} onClick={() => setPreviewDest(null)} role="presentation">
          <div ref={modalRef} className={styles.imagePreviewModal} role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <div>
                <h2 style={{ margin: 0, fontSize: "1.05rem" }}>{previewDest.name}</h2>
                <span className={styles.subtitle}>{getFullPath(previewDest)}</span>
              </div>
              <button type="button" className={styles.closeBtn} onClick={() => setPreviewDest(null)} aria-label="Close image preview">
                ✕
              </button>
            </div>
            <div className={styles.imagePreviewBody}>
              <img
                src={resolveImageUrl(previewDest.image_url) || DESTINATION_FALLBACK_IMAGE}
                alt={previewDest.name}
                className={styles.imagePreviewImg}
                onError={(e) => {
                  if (e.target.src !== DESTINATION_FALLBACK_IMAGE) {
                    e.target.src = DESTINATION_FALLBACK_IMAGE;
                  }
                }}
              />
            </div>
            <div className={styles.saasModalFooter}>
              <span className={styles.footerMeta}>Type: {(previewDest.type || "city").toUpperCase()}</span>
              <div className={styles.footerActions}>
                <button type="button" className={styles.ghostBtn} onClick={() => setPreviewDest(null)}>
                  Close
                </button>
                <button
                  type="button"
                  className={styles.primaryBtn}
                  onClick={() => {
                    const target = previewDest;
                    setPreviewDest(null);
                    openEdit(target);
                    window.setTimeout(() => {
                      mediaSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
                    }, 80);
                  }}
                >
                  Change Image
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Floating Toast Notification */}
      {toast.text && (
        <div
          className={`${styles.toast} ${toast.type === "error" ? styles.toastError : styles.toastSuccess}`}
          role="status"
          aria-live="polite"
        >
          <span>{toast.text}</span>
          <button
            type="button"
            className={styles.toastClose}
            onClick={() => setToast({ text: "", type: "" })}
            aria-label="Close notification"
          >
            ✕
          </button>
        </div>
      )}
    </div>
  );
}
