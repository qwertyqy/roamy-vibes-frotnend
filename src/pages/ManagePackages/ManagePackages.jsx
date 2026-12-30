import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import useApi from "../../hooks/useApi";
import {
  createPackage,
  deletePackage,
  listDestinations,
  publishPackage,
  searchPackages,
  unpublishPackage,
  updatePackage,
} from "../../services/package.service";
import {
  listAdminRegions,
  listAdminCategories,
} from "../../services/admin.service";
import { groupToursAdminService } from "../../services/groupToursAdmin.service";
import { errorMessage } from "../../services/api";
import { formatINR } from "../../utils/formatter";
import { suggestTagsForTrip } from "../../utils/tagSuggestions";
import { DEFAULT_FALLBACK_IMAGE, resolveImageUrl } from "../../utils/helper";
import Loader from "../../components/common/Loader";
import ErrorState from "../../components/common/ErrorState";
import ImageUpload from "../../components/common/ImageUpload";
import AdminTableActions from "../../components/admin/AdminTableActions";
import styles from "./ManagePackages.module.css";

const EMPTY_FORM = {
  title: "",
  slug: "",
  destination_id: "",
  region_id: "",
  category_id: "",
  category: "domestic",
  summary: "",
  description: "",
  duration_days: 5,
  duration_nights: 4,
  price_inr: 0, // Input in Rupees (₹)
  cover_image: "",
  status: "DRAFT",
  is_trending: false,
  is_viral: false,
  is_premium_group: false,
  themes_text: "",
  suitable_for_text: "",
  tag_ids: [],
  highlights: [],
  places: [],
  inclusions: [],
  exclusions: [],
};

const MODAL_TABS = [
  { id: "basic", label: "Basic Info" },
  { id: "insights", label: "Insights & Highlights" },
  { id: "places", label: "Places You'll Explore" },
  { id: "inclusions", label: "Inclusions & Exclusions" },
];

function normalizeIncExcList(arr) {
  if (!Array.isArray(arr)) return [];
  return arr
    .map((item) => {
      if (typeof item === "string") return { title: item, description: "" };
      if (item && typeof item === "object") {
        return { title: item.title || item.name || "", description: item.description || "" };
      }
      return null;
    })
    .filter((x) => x && x.title !== undefined);
}

function normalizePlacesList(arr) {
  if (!Array.isArray(arr)) return [];
  return arr.map((p, idx) => ({
    id: p.id || `place-${idx + 1}`,
    display_order: p.display_order ?? idx + 1,
    name: p.name || "",
    location: p.location || "",
    short_description: p.short_description || p.description || "",
    significance: p.significance || "",
    image: Array.isArray(p.images) && p.images[0] ? (typeof p.images[0] === "string" ? p.images[0] : p.images[0].url || "") : (p.image || ""),
  }));
}

function parseCsvTags(text) {
  return String(text || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

function getImageSrc(url) {
  return resolveImageUrl(url);
}

export default function ManagePackages() {
  const { data, loading, error, run } = useApi(
    () => searchPackages({ status: "ALL", page_size: 100 }),
    []
  );

  const [mode, setMode] = useState(null); // null | "create" | "edit"
  const [activeTab, setActiveTab] = useState("basic");
  const [form, setForm] = useState(EMPTY_FORM);
  const [destinations, setDestinations] = useState([]);
  const [regions, setRegions] = useState([]);
  const [categories, setCategories] = useState([]);
  const [tourTags, setTourTags] = useState([]);
  const [tagPickerOpen, setTagPickerOpen] = useState(false);
  const [tagPickerSearch, setTagPickerSearch] = useState("");
  const tagPickerRef = useRef(null);
  const tagPickerInputRef = useRef(null);
  const [editId, setEditId] = useState(null);
  const [msg, setMsg] = useState({ text: "", type: "" });
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(null); // package id
  const [busyActionId, setBusyActionId] = useState(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const [filterCategory, setFilterCategory] = useState("");
  const [filterDestination, setFilterDestination] = useState(searchParams.get("destination_id") || "");
  const [destDropdownOpen, setDestDropdownOpen] = useState(false);
  const [destFilterSearch, setDestFilterSearch] = useState("");
  const [destScope, setDestScope] = useState("ALL"); // ALL | INDIA | INTERNATIONAL
  const destFilterRef = useRef(null);
  const destSearchInputRef = useRef(null);
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    setFilterDestination(searchParams.get("destination_id") || "");
  }, [searchParams]);

  useEffect(() => {
    if (!destDropdownOpen) return undefined;
    const t = window.setTimeout(() => destSearchInputRef.current?.focus(), 20);
    const onOutside = (e) => {
      if (destFilterRef.current && !destFilterRef.current.contains(e.target)) {
        setDestDropdownOpen(false);
      }
    };
    const onKey = (e) => {
      if (e.key === "Escape") setDestDropdownOpen(false);
    };
    document.addEventListener("mousedown", onOutside);
    window.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(t);
      document.removeEventListener("mousedown", onOutside);
      window.removeEventListener("keydown", onKey);
    };
  }, [destDropdownOpen]);

  // Load destinations, regions, and categories from actual database
  useEffect(() => {
    listDestinations({ all: true })
      .then((res) => {
        if (Array.isArray(res)) setDestinations(res);
        else if (res?.items) setDestinations(res.items);
      })
      .catch(() => {});

    listAdminRegions()
      .then((res) => {
        if (Array.isArray(res)) setRegions(res);
      })
      .catch(() => {});

    listAdminCategories()
      .then((res) => {
        if (Array.isArray(res)) setCategories(res);
      })
      .catch(() => {});

    groupToursAdminService
      .getTags(true)
      .then((res) => {
        if (Array.isArray(res)) setTourTags(res);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!tagPickerOpen) return undefined;
    const t = window.setTimeout(() => tagPickerInputRef.current?.focus(), 20);
    const onOutside = (e) => {
      if (tagPickerRef.current && !tagPickerRef.current.contains(e.target)) {
        setTagPickerOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => {
      window.clearTimeout(t);
      document.removeEventListener("mousedown", onOutside);
    };
  }, [tagPickerOpen]);

  // Close open modal or confirmation dialog on Escape
  useEffect(() => {
    if (!mode && !confirmDelete) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        if (confirmDelete) setConfirmDelete(null);
        else closeForm();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mode, confirmDelete]);

  const showMsg = (text, type = "error") => setMsg({ text, type });

  // Regions filtered by currently chosen destination_id
  const filteredRegionsForForm = useMemo(() => {
    if (!form.destination_id) return regions;
    return regions.filter((r) => String(r.destination_id) === String(form.destination_id));
  }, [regions, form.destination_id]);

  // Rule-based smart tag suggestions for Add / Edit Package modal
  const suggestedTags = useMemo(() => {
    const destObj = destinations.find((d) => String(d.id) === String(form.destination_id));
    const regObj = regions.find((r) => String(r.id) === String(form.region_id));
    const catObj = categories.find((c) => String(c.id) === String(form.category_id));
    return suggestTagsForTrip({
      title: form.title,
      shortSummary: form.summary,
      description: form.description,
      destination: destObj?.name || "",
      region: regObj?.name || "",
      category: catObj?.name || catObj?.slug || form.category || "",
      travelThemes: form.themes_text,
      suitableFor: form.suitable_for_text,
      days: form.duration_days,
      priceInr: form.price_inr,
      availableTags: tourTags,
      selectedTagIdsOrSlugs: form.tag_ids || [],
    });
  }, [
    form.title,
    form.summary,
    form.description,
    form.destination_id,
    form.region_id,
    form.category_id,
    form.category,
    form.themes_text,
    form.suitable_for_text,
    form.duration_days,
    form.price_inr,
    form.tag_ids,
    destinations,
    regions,
    categories,
    tourTags,
  ]);

  const openCreate = () => {
    setForm(EMPTY_FORM);
    setEditId(null);
    setActiveTab("basic");
    setTagPickerOpen(false);
    setTagPickerSearch("");
    setMode("create");
    setMsg({ text: "", type: "" });
  };

  const openEdit = (pkg) => {
    setForm({
      title: pkg.title || "",
      slug: pkg.slug || "",
      destination_id: pkg.destination_id ? String(pkg.destination_id) : "",
      region_id: pkg.region_id ? String(pkg.region_id) : "",
      category_id: pkg.category_id ? String(pkg.category_id) : "",
      category: pkg.category || "domestic",
      summary: pkg.summary || "",
      description: pkg.description || "",
      duration_days: pkg.duration_days || 5,
      duration_nights: pkg.duration_nights || 4,
      // Convert paise to INR for display and editing
      price_inr: pkg.base_price ? Math.round(pkg.base_price / 100) : 0,
      cover_image: pkg.cover_image || "",
      status: pkg.status || "DRAFT",
      is_trending: Boolean(pkg.is_trending),
      is_viral: Boolean(pkg.is_viral),
      is_premium_group: Boolean(pkg.is_premium_group),
      themes_text: Array.isArray(pkg.themes) ? pkg.themes.join(", ") : "",
      suitable_for_text: Array.isArray(pkg.suitable_for) ? pkg.suitable_for.join(", ") : "",
      tag_ids: Array.isArray(pkg.tag_ids) ? pkg.tag_ids : [],
      highlights: Array.isArray(pkg.highlights) ? pkg.highlights : [],
      places: normalizePlacesList(pkg.places),
      inclusions: normalizeIncExcList(pkg.inclusions),
      exclusions: normalizeIncExcList(pkg.exclusions),
    });
    setEditId(pkg.id);
    setActiveTab("basic");
    setTagPickerOpen(false);
    setTagPickerSearch("");
    setMode("edit");
    setMsg({ text: "", type: "" });
  };

  const closeForm = () => {
    setMode(null);
    setEditId(null);
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((f) => ({ ...f, [name]: type === "checkbox" ? checked : value }));
  };

  const moveListItem = (field, index, delta) => {
    setForm((f) => {
      const next = [...f[field]];
      const target = index + delta;
      if (target < 0 || target >= next.length) return f;
      [next[index], next[target]] = [next[target], next[index]];
      return { ...f, [field]: next };
    });
  };

  const removeListItem = (field, index) => {
    setForm((f) => ({
      ...f,
      [field]: f[field].filter((_, i) => i !== index),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return showMsg("Package title is required.");
    if (!form.price_inr || Number(form.price_inr) <= 0)
      return showMsg("Price in INR must be greater than ₹0.");

    setSaving(true);
    setMsg({ text: "", type: "" });
    try {
      // Find matching category slug if category_id selected
      let catSlug = form.category;
      if (form.category_id) {
        const found = categories.find((c) => String(c.id) === String(form.category_id));
        if (found) catSlug = found.slug;
      }

      // Convert INR rupees to paise (paise = rupees * 100)
      const basePricePaise = Math.round(Number(form.price_inr) * 100);

      const cleanInc = form.inclusions
        .filter((x) => x.title?.trim())
        .map((x) => ({ title: x.title.trim(), description: (x.description || "").trim() }));
      const cleanExc = form.exclusions
        .filter((x) => x.title?.trim())
        .map((x) => ({ title: x.title.trim(), description: (x.description || "").trim() }));

      const payload = {
        title: form.title,
        slug: form.slug ? form.slug.trim() : undefined,
        destination_id: form.destination_id ? Number(form.destination_id) : null,
        region_id: form.region_id ? Number(form.region_id) : null,
        category_id: form.category_id ? Number(form.category_id) : null,
        category: catSlug,
        summary: form.summary,
        description: form.description,
        duration_days: Number(form.duration_days),
        duration_nights: Number(form.duration_nights),
        base_price: basePricePaise,
        cover_image: form.cover_image,
        status: form.status,
        is_trending: form.is_trending,
        is_viral: form.is_viral,
        is_premium_group: form.is_premium_group,
        themes: parseCsvTags(form.themes_text),
        suitable_for: parseCsvTags(form.suitable_for_text),
        tag_ids: Array.isArray(form.tag_ids) ? form.tag_ids : [],
        highlights: form.highlights.map((h) => h.trim()).filter(Boolean),
        inclusions: cleanInc,
        exclusions: cleanExc,
      };

      if (mode === "create") {
        await createPackage(payload);
        showMsg("Package created successfully!", "success");
      } else {
        await updatePackage(editId, payload);
        showMsg("Package updated successfully!", "success");
      }
      run();
      closeForm();
    } catch (e) {
      showMsg(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (pkg) => {
    if (busyActionId === pkg.id) return;
    setBusyActionId(pkg.id);
    setMsg({ text: "", type: "" });
    try {
      await (pkg.status === "PUBLISHED" ? unpublishPackage(pkg.id) : publishPackage(pkg.id));
      run();
      showMsg(`Package status toggled to ${pkg.status === "PUBLISHED" ? "UNPUBLISHED" : "PUBLISHED"}`, "success");
    } catch (e) {
      showMsg(errorMessage(e));
    } finally {
      setBusyActionId(null);
    }
  };

  const confirmAndDelete = async () => {
    if (!confirmDelete) return;
    try {
      await deletePackage(confirmDelete);
      run();
      setConfirmDelete(null);
      showMsg("Package deleted successfully.", "success");
    } catch (e) {
      showMsg(errorMessage(e));
      setConfirmDelete(null);
    }
  };

  const totalCount = data?.items?.length || 0;

  const { destById, childrenByParent, groupedDestinations, matchingDestIds } = useMemo(() => {
    const byId = new Map();
    const childrenMap = new Map();
    destinations.forEach((d) => {
      byId.set(d.id, d);
      if (d.parent_id) {
        if (!childrenMap.has(d.parent_id)) childrenMap.set(d.parent_id, []);
        childrenMap.get(d.parent_id).push(d);
      }
    });

    const getRootSlug = (d) => {
      let curr = d;
      const seen = new Set();
      while (curr && curr.parent_id && byId.has(curr.parent_id) && !seen.has(curr.id)) {
        seen.add(curr.id);
        curr = byId.get(curr.parent_id);
      }
      return (curr?.slug || "").toLowerCase();
    };

    const getDescendantIds = (rootId) => {
      const ids = new Set([rootId]);
      const queue = [rootId];
      while (queue.length > 0) {
        const currId = queue.shift();
        const ch = childrenMap.get(currId) || [];
        ch.forEach((c) => {
          if (!ids.has(c.id)) {
            ids.add(c.id);
            queue.push(c.id);
          }
        });
      }
      return ids;
    };

    // Live direct package counts from already-loaded packages
    const directPkgCounts = new Map();
    (data?.items || []).forEach((p) => {
      if (p.destination_id) {
        directPkgCounts.set(p.destination_id, (directPkgCounts.get(p.destination_id) || 0) + 1);
      }
    });

    const getRolledUpCount = (d) => {
      let sum = 0;
      getDescendantIds(d.id).forEach((id) => {
        sum += directPkgCounts.get(id) || 0;
      });
      return sum;
    };

    const excludedContainerTypes = new Set(["zone", "region", "continent"]);
    const excludedContainerSlugs = new Set(["india", "international", "cruises"]);

    const indiaStates = [];
    const indiaCities = [];
    const international = [];

    destinations.forEach((d) => {
      const slugL = (d.slug || "").toLowerCase();
      const typeL = (d.type || "").toLowerCase();
      if (excludedContainerSlugs.has(slugL) || excludedContainerTypes.has(typeL)) return;

      const rootSlug = getRootSlug(d);
      const count = getRolledUpCount(d);
      const parent = d.parent_id ? byId.get(d.parent_id) : null;
      const entry = {
        ...d,
        count,
        parentName: parent && !excludedContainerSlugs.has((parent.slug || "").toLowerCase()) && !excludedContainerTypes.has((parent.type || "").toLowerCase())
          ? parent.name
          : null,
      };

      if (rootSlug === "india") {
        if (typeL === "state") indiaStates.push(entry);
        else indiaCities.push(entry);
      } else if (rootSlug === "international") {
        international.push(entry);
      }
    });

    const sortGroup = (arr) =>
      arr.sort((a, b) => {
        if (a.count > 0 && b.count === 0) return -1;
        if (a.count === 0 && b.count > 0) return 1;
        if (b.count !== a.count) return b.count - a.count;
        return a.name.localeCompare(b.name);
      });

    sortGroup(indiaStates);
    sortGroup(indiaCities);
    sortGroup(international);

    const activeMatchSet = filterDestination
      ? getDescendantIds(Number(filterDestination))
      : null;

    return {
      destById: byId,
      childrenByParent: childrenMap,
      groupedDestinations: { indiaStates, indiaCities, international },
      matchingDestIds: activeMatchSet,
    };
  }, [destinations, data?.items, filterDestination]);

  const selectedDestObj = filterDestination ? destById.get(Number(filterDestination)) : null;

  const visibleDestGroups = useMemo(() => {
    const q = destFilterSearch.trim().toLowerCase();
    const filterList = (list) =>
      list.filter(
        (d) =>
          !q ||
          d.name.toLowerCase().includes(q) ||
          (d.parentName && d.parentName.toLowerCase().includes(q)) ||
          (d.slug && d.slug.toLowerCase().includes(q))
      );

    const groups = [];
    if (destScope === "ALL" || destScope === "INDIA") {
      const states = filterList(groupedDestinations.indiaStates);
      const cities = filterList(groupedDestinations.indiaCities);
      if (states.length) groups.push({ key: "india-states", label: "INDIA — STATES", items: states });
      if (cities.length) groups.push({ key: "india-cities", label: "INDIA — CITIES", items: cities });
    }
    if (destScope === "ALL" || destScope === "INTERNATIONAL") {
      const intl = filterList(groupedDestinations.international);
      if (intl.length) groups.push({ key: "international", label: "INTERNATIONAL", items: intl });
    }
    return groups;
  }, [groupedDestinations, destFilterSearch, destScope]);

  const selectDestinationFilter = (destId) => {
    const val = destId ? String(destId) : "";
    setFilterDestination(val);
    setDestDropdownOpen(false);
    setDestFilterSearch("");
    if (val) setSearchParams({ destination_id: val });
    else setSearchParams({});
  };

  const filteredItems = useMemo(() => {
    if (!data?.items) return [];
    return data.items.filter((p) => {
      const matchesSearch =
        !searchTerm ||
        p.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.slug.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCat =
        !filterCategory || p.category === filterCategory;
      const matchesDest =
        !matchingDestIds || (p.destination_id && matchingDestIds.has(Number(p.destination_id)));
      return matchesSearch && matchesCat && matchesDest;
    });
  }, [data?.items, searchTerm, filterCategory, matchingDestIds]);

  return (
    <div className={styles.wrap}>
      {/* Page Heading & Primary CTA */}
      <div className={styles.headerBar}>
        <div className={styles.titleArea}>
          <h1 className={styles.pageTitle}>Package Management</h1>
          <p className={styles.subtitle}>
            Add, edit, publish and manage Roamy Vibes holiday and tour packages.
          </p>
        </div>
        <div className={styles.headerActions}>
          <button type="button" className={styles.primaryBtn} onClick={openCreate}>
            <span aria-hidden="true">+</span>
            <span>Add Package</span>
          </button>
        </div>
      </div>

      {/* Balanced Search & Category Filter Toolbar */}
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
              placeholder="Search packages..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className={styles.searchInput}
              aria-label="Search packages"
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
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className={styles.filterSelect}
            aria-label="Filter by package category"
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.slug}>{c.name}</option>
            ))}
          </select>

          <div className={styles.destComboWrap} ref={destFilterRef}>
            <button
              type="button"
              className={`${styles.destComboTrigger} ${filterDestination ? styles.destComboTriggerActive : ""}`}
              aria-expanded={destDropdownOpen}
              aria-haspopup="listbox"
              aria-label="Filter by destination"
              onClick={() => setDestDropdownOpen((prev) => !prev)}
            >
              <span className={styles.destComboTriggerText}>
                {selectedDestObj ? selectedDestObj.name : "All Destinations"}
              </span>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
                <path d="m6 9 6 6 6-6" />
              </svg>
            </button>

            {destDropdownOpen && (
              <div className={styles.destComboMenu} role="listbox" aria-label="Destination filter options">
                <div className={styles.destScopeTabs} role="tablist" aria-label="Destination scope">
                  {[
                    { key: "ALL", label: "All" },
                    { key: "INDIA", label: "India" },
                    { key: "INTERNATIONAL", label: "International" },
                  ].map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      role="tab"
                      aria-selected={destScope === tab.key}
                      className={`${styles.destScopeTab} ${destScope === tab.key ? styles.destScopeTabActive : ""}`}
                      onClick={() => setDestScope(tab.key)}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div className={styles.destSearchBox}>
                  <input
                    ref={destSearchInputRef}
                    type="text"
                    className={styles.destSearchInput}
                    placeholder="Search state, city, or country..."
                    aria-label="Search destination filter"
                    value={destFilterSearch}
                    onChange={(e) => setDestFilterSearch(e.target.value)}
                  />
                </div>

                <div className={styles.destOptionsList}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={!filterDestination}
                    className={`${styles.destOptionBtn} ${!filterDestination ? styles.destOptionBtnActive : ""}`}
                    onClick={() => selectDestinationFilter("")}
                  >
                    <span>All Destinations</span>
                    <span className={styles.destCountPill}>{totalCount}</span>
                  </button>

                  {visibleDestGroups.length === 0 ? (
                    <div className={styles.destEmptyMsg}>No matching destinations</div>
                  ) : (
                    visibleDestGroups.map((group) => (
                      <div key={group.key} className={styles.destGroupBlock}>
                        <div className={styles.destGroupHeader}>{group.label}</div>
                        {group.items.map((item) => {
                          const isSelected = String(filterDestination) === String(item.id);
                          return (
                            <button
                              key={item.id}
                              type="button"
                              role="option"
                              aria-selected={isSelected}
                              className={`${styles.destOptionBtn} ${isSelected ? styles.destOptionBtnActive : ""} ${
                                item.count === 0 ? styles.destOptionMuted : ""
                              }`}
                              onClick={() => selectDestinationFilter(item.id)}
                            >
                              <span className={styles.destOptionMain}>
                                <span>{item.name}</span>
                                {item.parentName && (
                                  <span className={styles.destOptionParent}>· {item.parentName}</span>
                                )}
                              </span>
                              <span className={styles.destCountPill}>({item.count})</span>
                            </button>
                          );
                        })}
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {selectedDestObj && (
            <button
              type="button"
              className={styles.activeDestChip}
              onClick={() => selectDestinationFilter("")}
              title="Clear destination filter"
            >
              <span>{selectedDestObj.name}</span>
              <span aria-hidden="true">×</span>
            </button>
          )}
        </div>

        {!loading && !error && (
          <div className={styles.resultSummary}>
            Showing {filteredItems.length} of {totalCount}
          </div>
        )}
      </div>

      {msg.text && (
        <div className={`${styles.alert} ${msg.type === "success" ? styles.alertSuccess : styles.alertError}`} role="status">
          <span>{msg.text}</span>
          <button
            type="button"
            className={styles.alertClose}
            onClick={() => setMsg({ text: "", type: "" })}
            aria-label="Dismiss alert"
          >
            ✕
          </button>
        </div>
      )}

      {/* ── Package Form Modal ───────────────────────────────── */}
      {mode && (
        <div className={styles.modalOverlay} onClick={closeForm} role="presentation">
          <div className={styles.modal} role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h2>{mode === "create" ? "Add New Package" : `Edit Package: ${form.title}`}</h2>
              <button type="button" className={styles.closeBtn} onClick={closeForm} aria-label="Close modal">
                ✕
              </button>
            </div>

            <div className={styles.modalTabsBar} role="tablist" aria-label="Package editor sections">
              {MODAL_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab.id}
                  className={`${styles.modalTabBtn} ${activeTab === tab.id ? styles.modalTabBtnActive : ""}`}
                  onClick={() => setActiveTab(tab.id)}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <form onSubmit={handleSubmit} className={styles.form}>
              {activeTab === "basic" && (
                <>
                  {/* Dynamic Image Upload */}
                  <ImageUpload
                    label="Package Cover Image"
                    folder="packages"
                    value={form.cover_image}
                    onChange={(url) => setForm((f) => ({ ...f, cover_image: url }))}
                    helpText="JPG, PNG, or WEBP under 5 MB. Uploaded to Cloudinary and displayed on tour cards and hero."
                  />

              {/* Title & Slug */}
              <div className={styles.grid2}>
                <div className={styles.field}>
                  <label>Package Title *</label>
                  <input
                    name="title"
                    value={form.title}
                    onChange={handleChange}
                    required
                    className={styles.input}
                    placeholder="e.g. Royal Rajasthan Forts & Desert Safari"
                  />
                </div>
                <div className={styles.field}>
                  <label>Slug (auto-generated if left blank)</label>
                  <input
                    name="slug"
                    value={form.slug}
                    onChange={handleChange}
                    className={styles.input}
                    placeholder="royal-rajasthan-forts"
                  />
                </div>
              </div>

              {/* Destination, Region & Category Dropdowns */}
              <div className={styles.grid2}>
                <div className={styles.field}>
                  <label>Destination *</label>
                  <select
                    name="destination_id"
                    value={form.destination_id}
                    onChange={handleChange}
                    className={styles.input}
                  >
                    <option value="">-- Select Destination --</option>
                    {destinations.map((d) => (
                      <option key={d.id} value={d.id}>{d.name} ({d.type})</option>
                    ))}
                  </select>
                </div>

                <div className={styles.field}>
                  <label>Region</label>
                  <select
                    name="region_id"
                    value={form.region_id}
                    onChange={handleChange}
                    className={styles.input}
                  >
                    <option value="">-- Select Region (Optional) --</option>
                    {filteredRegionsForForm.map((r) => (
                      <option key={r.id} value={r.id}>{r.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className={styles.grid2}>
                <div className={styles.field}>
                  <label>Package Category *</label>
                  <select
                    name="category_id"
                    value={form.category_id}
                    onChange={(e) => {
                      const selId = e.target.value;
                      const catObj = categories.find((c) => String(c.id) === String(selId));
                      setForm((f) => ({
                        ...f,
                        category_id: selId,
                        category: catObj ? catObj.slug : f.category,
                      }));
                    }}
                    className={styles.input}
                  >
                    <option value="">-- Select Category --</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>

                <div className={styles.field}>
                  <label>Publication Status</label>
                  <select
                    name="status"
                    value={form.status}
                    onChange={handleChange}
                    className={styles.input}
                  >
                    <option value="DRAFT">DRAFT</option>
                    <option value="PUBLISHED">PUBLISHED</option>
                    <option value="UNPUBLISHED">UNPUBLISHED</option>
                    <option value="ARCHIVED">ARCHIVED</option>
                  </select>
                </div>
              </div>

              {/* Duration and Price in INR */}
              <div className={styles.grid2}>
                <div className={styles.field}>
                  <label>Duration (Days &amp; Nights)</label>
                  <div style={{ display: "flex", gap: 8 }}>
                    <input
                      type="number"
                      name="duration_days"
                      min="1"
                      value={form.duration_days}
                      onChange={handleChange}
                      className={styles.input}
                      placeholder="Days"
                    />
                    <input
                      type="number"
                      name="duration_nights"
                      min="0"
                      value={form.duration_nights}
                      onChange={handleChange}
                      className={styles.input}
                      placeholder="Nights"
                    />
                  </div>
                </div>

                <div className={styles.field}>
                  <label>Price in INR (₹) *</label>
                  <input
                    type="number"
                    name="price_inr"
                    min="1"
                    value={form.price_inr}
                    onChange={handleChange}
                    className={styles.input}
                    placeholder="e.g. 25000"
                  />
                  {form.price_inr > 0 && (
                    <small className={styles.hint}>
                      Formatted: {formatINR(form.price_inr * 100)} (Saved in database as {form.price_inr * 100} paise)
                    </small>
                  )}
                </div>
              </div>

              {/* Summary and Description */}
              <div className={styles.field}>
                <label>Short Summary</label>
                <input
                  name="summary"
                  value={form.summary}
                  onChange={handleChange}
                  className={styles.input}
                  placeholder="One-line summary shown on search cards"
                />
              </div>

              <div className={styles.field}>
                <label>Full Tour Description</label>
                <textarea
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  className={styles.textarea}
                  rows={4}
                  placeholder="Detailed tour highlights, day-by-day experience..."
                />
              </div>

              <div className={styles.grid2}>
                <div className={styles.field}>
                  <label>Travel Themes (comma-separated)</label>
                  <input
                    name="themes_text"
                    value={form.themes_text}
                    onChange={handleChange}
                    className={styles.input}
                    placeholder="e.g. temple, heritage, cultural"
                  />
                </div>
                <div className={styles.field}>
                  <label>Suitable For / Ideal For (comma-separated)</label>
                  <input
                    name="suitable_for_text"
                    value={form.suitable_for_text}
                    onChange={handleChange}
                    className={styles.input}
                    placeholder="e.g. families, couples, seniors"
                  />
                </div>
              </div>

              {/* Tour Tags Multi-Select Picker */}
              <div className={styles.field}>
                <label>Tour Tags</label>
                <div className={styles.tourTagsBox} ref={tagPickerRef}>
                  <div className={styles.tourTagsSelectedList}>
                    {(form.tag_ids || []).map((tid) => {
                      const tagObj = tourTags.find((t) => t.id === tid);
                      if (!tagObj) return null;
                      const color = tagObj.colour || "#0d9488";
                      const label = tagObj.labels?.en || tagObj.slug;
                      return (
                        <span
                          key={tagObj.id}
                          className={styles.tourTagPill}
                          style={{
                            borderColor: `${color}55`,
                            background: `${color}18`,
                            color,
                          }}
                        >
                          <span aria-hidden="true">●</span>
                          <span>{label}</span>
                          <button
                            type="button"
                            className={styles.tourTagRemoveBtn}
                            aria-label={`Remove tag ${label}`}
                            onClick={() =>
                              setForm((f) => ({
                                ...f,
                                tag_ids: (f.tag_ids || []).filter((id) => id !== tagObj.id),
                              }))
                            }
                          >
                            ×
                          </button>
                        </span>
                      );
                    })}

                    <button
                      type="button"
                      className={styles.tourTagAddBtn}
                      aria-expanded={tagPickerOpen}
                      onClick={() => setTagPickerOpen((prev) => !prev)}
                    >
                      + Add Tour Tag
                    </button>
                  </div>

                  {tagPickerOpen && (
                    <div className={styles.tourTagDropdown}>
                      <input
                        ref={tagPickerInputRef}
                        type="text"
                        className={styles.tourTagSearchInput}
                        placeholder="Search active tour tags..."
                        value={tagPickerSearch}
                        onChange={(e) => setTagPickerSearch(e.target.value)}
                      />
                      <div className={styles.tourTagOptionsList}>
                        {(() => {
                          const q = tagPickerSearch.trim().toLowerCase();
                          const available = tourTags.filter((t) => {
                            if ((form.tag_ids || []).includes(t.id)) return false;
                            if (!q) return true;
                            const lbl = (t.labels?.en || "").toLowerCase();
                            return lbl.includes(q) || (t.slug || "").toLowerCase().includes(q);
                          });
                          if (available.length === 0) {
                            return <div className={styles.tourTagEmpty}>No matching tags</div>;
                          }
                          return available.map((t) => {
                            const color = t.colour || "#0d9488";
                            const label = t.labels?.en || t.slug;
                            return (
                              <button
                                key={t.id}
                                type="button"
                                className={styles.tourTagOption}
                                onClick={() => {
                                  setForm((f) => ({
                                    ...f,
                                    tag_ids: Array.from(new Set([...(f.tag_ids || []), t.id])),
                                  }));
                                  setTagPickerSearch("");
                                }}
                              >
                                <span
                                  className={styles.tourTagOptionDot}
                                  style={{ background: color }}
                                />
                                <span className={styles.tourTagOptionLabel}>{label}</span>
                                <span className={styles.tourTagOptionSlug}>{t.slug}</span>
                              </button>
                            );
                          });
                        })()}
                      </div>
                    </div>
                  )}
                </div>

                {suggestedTags.length > 0 && (
                  <div className={styles.tagSuggestRow}>
                    <span className={styles.tagSuggestLabel}>
                      <svg
                        width="13"
                        height="13"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M12 3l1.912 5.813a2 2 0 0 0 1.275 1.275L21 12l-5.813 1.912a2 2 0 0 0-1.275 1.275L12 21l-1.912-5.813a2 2 0 0 0-1.275-1.275L3 12l5.813-1.912a2 2 0 0 0 1.275-1.275L12 3z" />
                      </svg>
                      Suggested:
                    </span>
                    <div className={styles.tagSuggestChips}>
                      {suggestedTags.map((tagItem) => {
                        const label = tagItem.labels?.en || tagItem.slug;
                        const color = tagItem.colour || "#0d9488";
                        return (
                          <button
                            key={tagItem.id}
                            type="button"
                            className={styles.tagSuggestChip}
                            style={{
                              borderColor: `${color}55`,
                              background: `${color}14`,
                              color,
                            }}
                            onClick={() =>
                              setForm((f) => ({
                                ...f,
                                tag_ids: Array.from(new Set([...(f.tag_ids || []), tagItem.id])),
                              }))
                            }
                          >
                            + {label}
                          </button>
                        );
                      })}
                      {suggestedTags.length >= 2 && (
                        <button
                          type="button"
                          className={styles.tagSuggestAddAll}
                          onClick={() =>
                            setForm((f) => ({
                              ...f,
                              tag_ids: Array.from(
                                new Set([...(f.tag_ids || []), ...suggestedTags.map((t) => t.id)])
                              ),
                            }))
                          }
                        >
                          Add all
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className={styles.checkRowGrid}>
                <label className={styles.checkRow}>
                  <input
                    type="checkbox"
                    name="is_trending"
                    checked={form.is_trending}
                    onChange={handleChange}
                  />
                  &nbsp;Trending Tour
                </label>
                <label className={styles.checkRow}>
                  <input
                    type="checkbox"
                    name="is_viral"
                    checked={form.is_viral}
                    onChange={handleChange}
                  />
                  &nbsp;Viral Highlight
                </label>
                <label className={styles.checkRow}>
                  <input
                    type="checkbox"
                    name="is_premium_group"
                    checked={form.is_premium_group}
                    onChange={handleChange}
                  />
                  &nbsp;Premium Group Tour
                </label>
              </div>
                </>
              )}

              {activeTab === "insights" && (
                <div className={styles.tabSection}>
                  <div className={styles.tabInfoBanner}>
                    <strong>Category Insights:</strong> On the customer page, the 3-column insights strip dynamically reads your selected <strong>Category</strong>, <strong>Destination</strong>, <strong>Region</strong>, and <strong>Suitable For</strong> tags. Add curated package highlights below.
                  </div>

                  <div className={styles.builderHeader}>
                    <div>
                      <h3 className={styles.builderTitle}>Curated Highlights</h3>
                      <p className={styles.builderSub}>Displayed in the Journey Overview section.</p>
                    </div>
                    <button
                      type="button"
                      className={styles.btnAction}
                      onClick={() => setForm((f) => ({ ...f, highlights: [...f.highlights, ""] }))}
                    >
                      + Add Highlight
                    </button>
                  </div>

                  {form.highlights.length === 0 ? (
                    <p className={styles.builderEmpty}>No highlights added yet.</p>
                  ) : (
                    <div className={styles.builderList}>
                      {form.highlights.map((item, idx) => (
                        <div key={idx} className={styles.builderRowInline}>
                          <input
                            value={item}
                            onChange={(e) => {
                              const val = e.target.value;
                              setForm((f) => {
                                const next = [...f.highlights];
                                next[idx] = val;
                                return { ...f, highlights: next };
                              });
                            }}
                            className={styles.input}
                            placeholder={`Highlight #${idx + 1}`}
                          />
                          <div className={styles.rowBtns}>
                            <button type="button" className={styles.btnIcon} disabled={idx === 0} onClick={() => moveListItem("highlights", idx, -1)} aria-label="Move up">↑</button>
                            <button type="button" className={styles.btnIcon} disabled={idx === form.highlights.length - 1} onClick={() => moveListItem("highlights", idx, 1)} aria-label="Move down">↓</button>
                            <button type="button" className={`${styles.btnIcon} ${styles.btnDanger}`} onClick={() => removeListItem("highlights", idx)} aria-label="Remove highlight">✕</button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {activeTab === "places" && (
                <div className={styles.tabSection}>
                  <div className={styles.tabInfoBanner}>
                    <strong>Schema Notice:</strong> Per-package <code>places[]</code> persistence requires adding a <code>places</code> JSON column to MySQL <code>packages</code> (pending migration approval). Until migrated, the customer page derives Places You&apos;ll Explore dynamically from the package&apos;s Destination &amp; Region.
                  </div>

                  <div className={styles.builderHeader}>
                    <div>
                      <h3 className={styles.builderTitle}>Places You&apos;ll Explore</h3>
                      <p className={styles.builderSub}>Add landmarks, temples, or attractions with Cloudinary images.</p>
                    </div>
                    <button
                      type="button"
                      className={styles.btnAction}
                      onClick={() =>
                        setForm((f) => ({
                          ...f,
                          places: [
                            ...f.places,
                            { id: `place-${Date.now()}`, name: "", location: "", short_description: "", significance: "", image: "" },
                          ],
                        }))
                      }
                    >
                      + Add Place
                    </button>
                  </div>

                  {form.places.length === 0 ? (
                    <p className={styles.builderEmpty}>No custom places added. Destination &amp; Region cards will display automatically.</p>
                  ) : (
                    <div className={styles.builderList}>
                      {form.places.map((pl, idx) => (
                        <div key={pl.id || idx} className={styles.builderCard}>
                          <div className={styles.builderCardTop}>
                            <strong>Place #{idx + 1}</strong>
                            <div className={styles.rowBtns}>
                              <button type="button" className={styles.btnIcon} disabled={idx === 0} onClick={() => moveListItem("places", idx, -1)} aria-label="Move place up">↑</button>
                              <button type="button" className={styles.btnIcon} disabled={idx === form.places.length - 1} onClick={() => moveListItem("places", idx, 1)} aria-label="Move place down">↓</button>
                              <button type="button" className={`${styles.btnIcon} ${styles.btnDanger}`} onClick={() => removeListItem("places", idx)} aria-label="Remove place">✕</button>
                            </div>
                          </div>

                          <div className={styles.grid2}>
                            <div className={styles.field}>
                              <label>Place Name</label>
                              <input
                                className={styles.input}
                                value={pl.name}
                                placeholder="e.g. Meenakshi Amman Temple"
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setForm((f) => {
                                    const next = [...f.places];
                                    next[idx] = { ...next[idx], name: val };
                                    return { ...f, places: next };
                                  });
                                }}
                              />
                            </div>
                            <div className={styles.field}>
                              <label>Location / Subtitle</label>
                              <input
                                className={styles.input}
                                value={pl.location}
                                placeholder="e.g. Madurai, Tamil Nadu"
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setForm((f) => {
                                    const next = [...f.places];
                                    next[idx] = { ...next[idx], location: val };
                                    return { ...f, places: next };
                                  });
                                }}
                              />
                            </div>
                          </div>

                          <div className={styles.field}>
                            <label>Short Description</label>
                            <textarea
                              rows={2}
                              className={styles.textarea}
                              value={pl.short_description}
                              onChange={(e) => {
                                const val = e.target.value;
                                setForm((f) => {
                                  const next = [...f.places];
                                  next[idx] = { ...next[idx], short_description: val };
                                  return { ...f, places: next };
                                });
                              }}
                            />
                          </div>

                          <div className={styles.field}>
                            <label>Highlight Tag / Significance</label>
                            <input
                              className={styles.input}
                              value={pl.significance}
                              placeholder="e.g. Iconic Dravidian architecture"
                              onChange={(e) => {
                                const val = e.target.value;
                                setForm((f) => {
                                  const next = [...f.places];
                                  next[idx] = { ...next[idx], significance: val };
                                  return { ...f, places: next };
                                });
                              }}
                            />
                          </div>

                          <ImageUpload
                            label="Place Image (Cloudinary)"
                            folder="destinations"
                            value={pl.image}
                            onChange={(url) =>
                              setForm((f) => {
                                const next = [...f.places];
                                next[idx] = { ...next[idx], image: url };
                                return { ...f, places: next };
                              })
                            }
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {activeTab === "inclusions" && (
                <div className={styles.tabSection}>
                  <div className={styles.builderHeader}>
                    <div>
                      <h3 className={styles.builderTitle}>What&apos;s Included</h3>
                      <p className={styles.builderSub}>Saved directly to MySQL and rendered in Inclusions &amp; Exclusions.</p>
                    </div>
                    <button
                      type="button"
                      className={styles.btnAction}
                      onClick={() => setForm((f) => ({ ...f, inclusions: [...f.inclusions, { title: "", description: "" }] }))}
                    >
                      + Add Inclusion
                    </button>
                  </div>

                  {form.inclusions.length === 0 ? (
                    <p className={styles.builderEmpty}>No inclusions added yet.</p>
                  ) : (
                    <div className={styles.builderList}>
                      {form.inclusions.map((inc, idx) => (
                        <div key={idx} className={styles.builderCard}>
                          <div className={styles.builderCardTop}>
                            <strong>Inclusion #{idx + 1}</strong>
                            <div className={styles.rowBtns}>
                              <button type="button" className={styles.btnIcon} disabled={idx === 0} onClick={() => moveListItem("inclusions", idx, -1)} aria-label="Move inclusion up">↑</button>
                              <button type="button" className={styles.btnIcon} disabled={idx === form.inclusions.length - 1} onClick={() => moveListItem("inclusions", idx, 1)} aria-label="Move inclusion down">↓</button>
                              <button type="button" className={`${styles.btnIcon} ${styles.btnDanger}`} onClick={() => removeListItem("inclusions", idx)} aria-label="Remove inclusion">✕</button>
                            </div>
                          </div>
                          <div className={styles.grid2}>
                            <input
                              className={styles.input}
                              placeholder="Service Title (e.g. Heritage Stay)"
                              value={inc.title}
                              onChange={(e) => {
                                const val = e.target.value;
                                setForm((f) => {
                                  const next = [...f.inclusions];
                                  next[idx] = { ...next[idx], title: val };
                                  return { ...f, inclusions: next };
                                });
                              }}
                            />
                            <input
                              className={styles.input}
                              placeholder="Optional description"
                              value={inc.description}
                              onChange={(e) => {
                                const val = e.target.value;
                                setForm((f) => {
                                  const next = [...f.inclusions];
                                  next[idx] = { ...next[idx], description: val };
                                  return { ...f, inclusions: next };
                                });
                              }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className={styles.builderHeader} style={{ marginTop: 22 }}>
                    <div>
                      <h3 className={styles.builderTitle}>What&apos;s Not Included</h3>
                      <p className={styles.builderSub}>Optional charges or exclusions shown alongside inclusions.</p>
                    </div>
                    <button
                      type="button"
                      className={styles.btnAction}
                      onClick={() => setForm((f) => ({ ...f, exclusions: [...f.exclusions, { title: "", description: "" }] }))}
                    >
                      + Add Exclusion
                    </button>
                  </div>

                  {form.exclusions.length === 0 ? (
                    <p className={styles.builderEmpty}>No exclusions added yet.</p>
                  ) : (
                    <div className={styles.builderList}>
                      {form.exclusions.map((exc, idx) => (
                        <div key={idx} className={styles.builderCard}>
                          <div className={styles.builderCardTop}>
                            <strong>Exclusion #{idx + 1}</strong>
                            <div className={styles.rowBtns}>
                              <button type="button" className={styles.btnIcon} disabled={idx === 0} onClick={() => moveListItem("exclusions", idx, -1)} aria-label="Move exclusion up">↑</button>
                              <button type="button" className={styles.btnIcon} disabled={idx === form.exclusions.length - 1} onClick={() => moveListItem("exclusions", idx, 1)} aria-label="Move exclusion down">↓</button>
                              <button type="button" className={`${styles.btnIcon} ${styles.btnDanger}`} onClick={() => removeListItem("exclusions", idx)} aria-label="Remove exclusion">✕</button>
                            </div>
                          </div>
                          <div className={styles.grid2}>
                            <input
                              className={styles.input}
                              placeholder="Exclusion Title (e.g. Airfare)"
                              value={exc.title}
                              onChange={(e) => {
                                const val = e.target.value;
                                setForm((f) => {
                                  const next = [...f.exclusions];
                                  next[idx] = { ...next[idx], title: val };
                                  return { ...f, exclusions: next };
                                });
                              }}
                            />
                            <input
                              className={styles.input}
                              placeholder="Optional description"
                              value={exc.description}
                              onChange={(e) => {
                                const val = e.target.value;
                                setForm((f) => {
                                  const next = [...f.exclusions];
                                  next[idx] = { ...next[idx], description: val };
                                  return { ...f, exclusions: next };
                                });
                              }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className={styles.formActions}>
                <button type="button" className={styles.btnAction} onClick={closeForm} disabled={saving}>
                  Cancel
                </button>
                <button type="submit" className={styles.primaryBtn} disabled={saving}>
                  {saving ? "Saving…" : mode === "create" ? "Create Package" : "Update Package"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Delete Confirm Modal ────────────────────────────── */}
      {confirmDelete && (
        <div className={styles.modalOverlay} onClick={() => setConfirmDelete(null)} role="presentation">
          <div className={styles.confirmModal} role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <h3>Delete Package?</h3>
            <p>This action cannot be undone. If bookings exist for this package, deletion will be safely rejected.</p>
            <div className={styles.confirmActions}>
              <button type="button" className={styles.btnAction} onClick={() => setConfirmDelete(null)}>
                Cancel
              </button>
              <button type="button" className={`${styles.btnAction} ${styles.btnDangerSolid}`} onClick={confirmAndDelete}>
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Package List Table ──────────────────────────────── */}
      {loading ? (
        <Loader />
      ) : error ? (
        <ErrorState message={error} onRetry={run} />
      ) : !filteredItems.length ? (
        <div className={styles.empty}>
          <p>No packages found matching your filters. Click <strong>+ Add Package</strong> to create one.</p>
        </div>
      ) : (
        <div className={styles.tableCard}>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th style={{ width: 56 }}>Image</th>
                  <th>Title</th>
                  <th>Destination &amp; Region</th>
                  <th>Category</th>
                  <th>Price / Duration</th>
                  <th>Status</th>
                  <th style={{ textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredItems.map((pkg) => {
                  const isPublished = pkg.status === "PUBLISHED";
                  return (
                    <tr key={pkg.id}>
                      <td>
                        {pkg.cover_image ? (
                          <div className={styles.thumbWrap}>
                            <img
                              src={getImageSrc(pkg.cover_image)}
                              alt={pkg.title}
                              className={styles.thumb}
                              onError={(e) => {
                                if (e.target.src !== DEFAULT_FALLBACK_IMAGE) {
                                  e.target.src = DEFAULT_FALLBACK_IMAGE;
                                }
                              }}
                            />
                          </div>
                        ) : (
                          <div className={styles.noThumb} aria-label="No package image">📷</div>
                        )}
                      </td>
                      <td className={styles.titleCell}>
                        <strong className={styles.pkgTitle}>{pkg.title}</strong>
                        <div className={styles.slugText} title={pkg.slug}>{pkg.slug}</div>
                      </td>
                      <td className={styles.destCell}>
                        <div className={styles.destPrimary}>{pkg.destination ? pkg.destination.name : "—"}</div>
                        {pkg.region && <div className={styles.dest}>{pkg.region.name}</div>}
                      </td>
                      <td>
                        <span className={`${styles.badge} ${styles.catBadge} ${styles[`cat_${pkg.category}`] || ""}`}>
                          {pkg.package_category?.name || pkg.category}
                        </span>
                      </td>
                      <td className={styles.priceCell}>
                        <strong className={styles.priceAmount}>{formatINR(pkg.base_price)}</strong>
                        <div className={styles.durationSub}>
                          {pkg.duration_days}D / {pkg.duration_nights}N
                        </div>
                      </td>
                      <td style={{ whiteSpace: "nowrap" }}>
                        <span className={`${styles.badge} ${styles.statusBadge} ${isPublished ? styles.pub : styles.draft}`}>
                          {pkg.status}
                        </span>
                      </td>
                      <td className={styles.actionsCell}>
                        <AdminTableActions
                          itemName={pkg.title}
                          viewTo={`/packages/${pkg.slug}`}
                          viewLabel="View ↗"
                          onEdit={() => openEdit(pkg)}
                          isPositiveToggle={!isPublished}
                          toggleLabel={isPublished ? "Unpublish" : "Publish"}
                          onToggleStatus={() => toggleStatus(pkg)}
                          onDelete={() => setConfirmDelete(pkg.id)}
                          busy={busyActionId === pkg.id}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
