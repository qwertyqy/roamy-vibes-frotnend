import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { formatINR, formatDateShort } from "../../utils/formatter";
import { useLanguage } from "../../context/LanguageContext";
import DepartureCard from "../GroupTours/DepartureCard";
import {
  createAdminDeparture,
  updateAdminDeparture,
  getAdminDepartureDetail,
  cloneDeparture,
  cancelDeparture,
} from "../../services/departure.service";
import { groupToursAdminService } from "../../services/groupToursAdmin.service";
import styles from "./DepartureFormDrawer.module.css";

const EMPTY_FORM = {
  package_id: "",
  start_date: "",
  end_date: "",
  city_id: "",
  departure_city: "Chennai",
  capacity: 30,
  min_group_size: 15,
  price: "",
  early_bird_price: "",
  early_bird_until: "",
  room_twin: "",
  room_triple: "",
  room_single_supplement: "",
  room_child_with_bed: "",
  room_child_no_bed: "",
  transport_mode: "flight",
  flight_included: false,
  pickup_point: "",
  pickup_time: "",
  tag_ids: [],
  tour_leader_id: "",
  featured: false,
  hidden: false,
  sales_closed: false,
  internal_notes: "",
};

export default function DepartureFormDrawer({
  isOpen,
  departureId,
  initialStartDate = "",
  packagesList = [],
  citiesList = [],
  tagsList = [],
  leadersList = [],
  onClose,
  onSaved,
  onRefreshAux,
  showToast,
}) {
  const { lang } = useLanguage();
  const [form, setForm] = useState(EMPTY_FORM);
  const [initialForm, setInitialForm] = useState(EMPTY_FORM);
  const [isDirty, setIsDirty] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const [editingDeparture, setEditingDeparture] = useState(null);

  // Quick Add Modals
  const [quickAddType, setQuickAddType] = useState(null); // "city" | "tag" | "leader" | "cancel"
  const [cityModal, setCityModal] = useState({ name: "", state: "", code: "" });
  const [tagModal, setTagModal] = useState({ label_en: "", label_ta: "", label_hi: "", colour: "#10b981", icon: "✨" });
  const [leaderModal, setLeaderModal] = useState({ name: "", phone: "", email: "", experience_years: 2, language_ids: [] });
  const [cancelReason, setCancelReason] = useState("");
  const [auxLanguages, setAuxLanguages] = useState([]);

  // Load languages for leader modal if needed
  useEffect(() => {
    if (quickAddType === "leader" && auxLanguages.length === 0) {
      groupToursAdminService.getLanguages(true).then((res) => {
        setAuxLanguages(Array.isArray(res) ? res : []);
      }).catch(() => {});
    }
  }, [quickAddType, auxLanguages.length]);

  // Load departure detail when departureId changes
  useEffect(() => {
    if (!isOpen) return;

    if (departureId) {
      setLoading(true);
      getAdminDepartureDetail(departureId)
        .then((detail) => {
          const dep = detail.departure || detail;
          setEditingDeparture(dep);
          const pbr = dep.price_by_room || {};
          const effPrice = dep.price ?? dep.price_override;
          const loaded = {
            package_id: dep.package_id || "",
            start_date: dep.start_date ? String(dep.start_date).slice(0, 10) : "",
            end_date: dep.end_date ? String(dep.end_date).slice(0, 10) : "",
            city_id: dep.city_id ? String(dep.city_id) : "",
            departure_city: dep.departure_city || "Chennai",
            capacity: dep.capacity || 30,
            min_group_size: dep.min_group_size || 15,
            price: effPrice ? String(effPrice / 100) : "",
            early_bird_price: dep.early_bird_price ? String(dep.early_bird_price / 100) : "",
            early_bird_until: dep.early_bird_until ? String(dep.early_bird_until).slice(0, 10) : "",
            room_twin: pbr.twin ? String(pbr.twin / 100) : "",
            room_triple: pbr.triple ? String(pbr.triple / 100) : "",
            room_single_supplement: pbr.single_supplement ? String(pbr.single_supplement / 100) : "",
            room_child_with_bed: pbr.child_with_bed ? String(pbr.child_with_bed / 100) : "",
            room_child_no_bed: pbr.child_no_bed ? String(pbr.child_no_bed / 100) : "",
            transport_mode: dep.transport_mode || "flight",
            flight_included: Boolean(dep.flight_included),
            pickup_point: dep.pickup_point || "",
            pickup_time: dep.pickup_time || "",
            tag_ids: dep.tag_objects ? dep.tag_objects.map((t) => t.id) : (dep.tag_ids || []),
            tour_leader_id: dep.tour_leader_id ? String(dep.tour_leader_id) : "",
            featured: Boolean(dep.featured),
            hidden: Boolean(dep.hidden),
            sales_closed: Boolean(dep.sales_closed),
            internal_notes: dep.internal_notes || dep.notes || "",
          };
          setForm(loaded);
          setInitialForm(loaded);
          setIsDirty(false);
          setErrors({});
        })
        .catch((err) => {
          showToast(err?.response?.data?.detail || err?.message || "Failed to load departure details", "error");
        })
        .finally(() => setLoading(false));
    } else {
      const nextEmpty = { ...EMPTY_FORM, start_date: initialStartDate || "" };
      setEditingDeparture(null);
      setForm(nextEmpty);
      setInitialForm(nextEmpty);
      setIsDirty(false);
      setErrors({});
    }
  }, [isOpen, departureId, initialStartDate, showToast]);

  // Track isDirty
  const updateFormField = (field, value) => {
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      setIsDirty(JSON.stringify(next) !== JSON.stringify(initialForm));
      return next;
    });
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: null }));
    }
  };

  // Selected package info
  const selectedPackage = useMemo(() => {
    if (!form.package_id) return null;
    return packagesList.find((p) => String(p.id) === String(form.package_id)) || null;
  }, [form.package_id, packagesList]);

  // Searchable Package combobox state
  const [packageDropdownOpen, setPackageDropdownOpen] = useState(false);
  const [packageSearch, setPackageSearch] = useState("");
  const packagePickerRef = useRef(null);
  const packageSearchInputRef = useRef(null);

  const getPackageMeta = useCallback((pkg) => {
    if (!pkg) return { days: 0, nights: 0 };
    const days = Number(pkg.days ?? pkg.duration_days ?? 0);
    const rawNights = Number(pkg.nights ?? 0);
    const nights = rawNights > 0 ? rawNights : Math.max(0, days - 1);
    return { days, nights };
  }, []);

  const filteredPackages = useMemo(() => {
    const q = packageSearch.trim().toLowerCase();
    if (!q) return packagesList;
    return packagesList.filter((pkg) => {
      const destText =
        typeof pkg.destination === "string"
          ? pkg.destination
          : pkg.destination?.name || pkg.destination_name || "";
      const regionText =
        typeof pkg.region === "string"
          ? pkg.region
          : pkg.region?.name || pkg.region_name || "";
      const haystack = [pkg.title, destText, regionText, pkg.slug]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [packagesList, packageSearch]);

  useEffect(() => {
    if (!isOpen) {
      setPackageDropdownOpen(false);
      setPackageSearch("");
    }
  }, [isOpen]);

  useEffect(() => {
    if (!packageDropdownOpen) return;

    const frameId = requestAnimationFrame(() => {
      packageSearchInputRef.current?.focus();
    });

    const handleClickOutside = (event) => {
      if (packagePickerRef.current && !packagePickerRef.current.contains(event.target)) {
        setPackageDropdownOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        setPackageDropdownOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape, true);
    return () => {
      cancelAnimationFrame(frameId);
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape, true);
    };
  }, [packageDropdownOpen]);

  // When package changes, auto-fill price and end_date if appropriate
  const selectPackageById = (pkgId) => {
    const pkg = packagesList.find((p) => String(p.id) === String(pkgId));
    let nextEndDate = form.end_date;
    let nextPrice = form.price;

    if (pkg) {
      if (form.start_date) {
        const days = pkg.days || pkg.duration_days || 1;
        const s = new Date(form.start_date);
        s.setDate(s.getDate() + days);
        nextEndDate = s.toISOString().slice(0, 10);
      }
      if (!form.price && pkg.base_price) {
        nextPrice = String(pkg.base_price / 100);
      }
    }

    setForm((prev) => {
      const next = {
        ...prev,
        package_id: pkgId,
        end_date: nextEndDate,
        price: nextPrice,
      };
      setIsDirty(JSON.stringify(next) !== JSON.stringify(initialForm));
      return next;
    });
    setErrors((prev) => ({ ...prev, package_id: null }));
  };

  // When start_date changes, auto-calculate end_date if package is selected
  const handleStartDateChange = (e) => {
    const startDateVal = e.target.value;
    let nextEndDate = form.end_date;

    if (startDateVal && selectedPackage) {
      const days = selectedPackage.days || selectedPackage.duration_days || 1;
      const s = new Date(startDateVal);
      s.setDate(s.getDate() + days);
      nextEndDate = s.toISOString().slice(0, 10);
    }

    setForm((prev) => {
      const next = {
        ...prev,
        start_date: startDateVal,
        end_date: nextEndDate,
      };
      setIsDirty(JSON.stringify(next) !== JSON.stringify(initialForm));
      return next;
    });
    setErrors((prev) => ({ ...prev, start_date: null, end_date: null }));
  };

  // Saving percent calculation
  const savingsCalculation = useMemo(() => {
    const regular = parseFloat(form.price) || 0;
    const early = parseFloat(form.early_bird_price) || 0;
    if (regular > 0 && early > 0 && early < regular) {
      const diff = regular - early;
      const pct = Math.round((diff / regular) * 100);
      return { diff, pct };
    }
    return null;
  }, [form.price, form.early_bird_price]);

  // Tag toggle
  const toggleTag = (tagId) => {
    const current = form.tag_ids || [];
    const exists = current.includes(tagId);
    const updated = exists ? current.filter((id) => id !== tagId) : [...current, tagId];
    updateFormField("tag_ids", updated);
  };

  // Validation
  const validate = () => {
    const newErrors = {};

    if (!form.package_id) {
      newErrors.package_id = "Please select a package.";
    }
    if (!form.start_date) {
      newErrors.start_date = "Start date is required.";
    }
    if (!form.end_date) {
      newErrors.end_date = "End date is required.";
    } else if (form.start_date && form.end_date <= form.start_date) {
      newErrors.end_date = "End date must be strictly after start date.";
    }

    if (!form.city_id && !form.departure_city) {
      newErrors.city_id = "Departure city is required.";
    }

    const cap = parseInt(form.capacity, 10);
    if (!cap || cap < 1) {
      newErrors.capacity = "Capacity must be at least 1.";
    } else if (editingDeparture) {
      const booked = editingDeparture.booked || 0;
      const holds = editingDeparture.active_holds || 0;
      const minAllowed = booked + holds;
      if (cap < minAllowed) {
        newErrors.capacity = `Capacity cannot be dropped below booked + held (${minAllowed}).`;
      }
    }

    const minGroup = parseInt(form.min_group_size, 10);
    if (!minGroup || minGroup < 1) {
      newErrors.min_group_size = "Minimum group size must be at least 1.";
    } else if (cap && minGroup > cap) {
      newErrors.min_group_size = "Minimum group size cannot exceed capacity.";
    }

    const priceVal = parseFloat(form.price);
    if (!priceVal || priceVal <= 0) {
      newErrors.price = "Price per person must be greater than 0.";
    }

    const earlyPrice = parseFloat(form.early_bird_price);
    if (form.early_bird_price) {
      if (!earlyPrice || earlyPrice <= 0) {
        newErrors.early_bird_price = "Early bird price must be greater than 0.";
      } else if (priceVal && earlyPrice >= priceVal) {
        newErrors.early_bird_price = "Early bird price must be strictly less than standard price.";
      }

      if (!form.early_bird_until) {
        newErrors.early_bird_until = "Early bird valid date is required when early bird price is set.";
      } else if (form.start_date && form.early_bird_until >= form.start_date) {
        newErrors.early_bird_until = "Early bird valid date must be strictly before the tour start date.";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Safe Close with Unsaved-changes warning
  const handleRequestClose = useCallback(() => {
    if (isDirty) {
      const discard = window.confirm("You have unsaved changes. Are you sure you want to discard them and close?");
      if (!discard) return;
    }
    onClose();
  }, [isDirty, onClose]);

  // Submit Save
  const handleSave = async (andAddAnother = false) => {
    if (!validate()) {
      showToast("Please correct the errors in the form.", "error");
      return;
    }

    setSaving(true);
    try {
      // Build price_by_room payload: convert to integer paise, empty/0 -> null
      const cleanRoom = (val) => {
        const num = parseFloat(val);
        return num && num > 0 ? Math.round(num * 100) : null;
      };

      const cityObj = citiesList.find((c) => String(c.id) === String(form.city_id));
      const cityName = cityObj ? cityObj.name : form.departure_city || "Chennai";

      const payload = {
        package_id: parseInt(form.package_id, 10),
        start_date: form.start_date,
        end_date: form.end_date,
        city_id: form.city_id ? parseInt(form.city_id, 10) : null,
        departure_city: cityName,
        capacity: parseInt(form.capacity, 10),
        min_group_size: parseInt(form.min_group_size, 10),
        price: Math.round(parseFloat(form.price) * 100),
        price_override: Math.round(parseFloat(form.price) * 100),
        early_bird_price: form.early_bird_price ? Math.round(parseFloat(form.early_bird_price) * 100) : null,
        early_bird_until: form.early_bird_until || null,
        price_by_room: {
          twin: cleanRoom(form.room_twin),
          triple: cleanRoom(form.room_triple),
          single_supplement: cleanRoom(form.room_single_supplement),
          child_with_bed: cleanRoom(form.room_child_with_bed),
          child_no_bed: cleanRoom(form.room_child_no_bed),
        },
        transport_mode: form.transport_mode,
        flight_included: Boolean(form.flight_included),
        pickup_point: form.pickup_point || null,
        pickup_time: form.pickup_time || null,
        tag_ids: form.tag_ids || [],
        tour_leader_id: form.tour_leader_id ? parseInt(form.tour_leader_id, 10) : null,
        featured: Boolean(form.featured),
        hidden: Boolean(form.hidden),
        sales_closed: Boolean(form.sales_closed),
        internal_notes: form.internal_notes || null,
        notes: form.internal_notes || null,
        is_active: true,
      };

      let result;
      if (departureId) {
        result = await updateAdminDeparture(departureId, payload);
        showToast("Departure updated successfully!", "success");
      } else {
        result = await createAdminDeparture(payload);
        showToast("Departure created successfully!", "success");
      }

      setIsDirty(false);
      if (onSaved) onSaved(result, andAddAnother);

      if (andAddAnother) {
        setForm(EMPTY_FORM);
        setInitialForm(EMPTY_FORM);
        setEditingDeparture(null);
        setErrors({});
      } else {
        onClose();
      }
    } catch (err) {
      showToast(err?.response?.data?.detail || err?.message || "Failed to save departure", "error");
    } finally {
      setSaving(false);
    }
  };

  // Duplicate Action
  const handleDuplicate = async () => {
    if (!departureId) return;
    if (!window.confirm("Duplicate this departure for next week (+7 days)?")) return;

    setSaving(true);
    try {
      const cloned = await cloneDeparture(departureId);
      showToast(`Departure duplicated successfully! Cloned ID #${cloned.id}`, "success");
      setIsDirty(false);
      if (onSaved) onSaved(cloned, false);
      onClose();
    } catch (err) {
      showToast(err?.response?.data?.detail || err?.message || "Failed to duplicate departure", "error");
    } finally {
      setSaving(false);
    }
  };

  // Cancel Departure Action
  const handleConfirmCancel = async () => {
    if (!departureId || !cancelReason.trim()) {
      showToast("Please provide a reason for cancelling this departure.", "error");
      return;
    }

    setSaving(true);
    try {
      const updated = await cancelDeparture(departureId, cancelReason.trim());
      showToast("Departure cancelled successfully.", "success");
      setQuickAddType(null);
      setCancelReason("");
      setIsDirty(false);
      if (onSaved) onSaved(updated, false);
      onClose();
    } catch (err) {
      showToast(err?.response?.data?.detail || err?.message || "Failed to cancel departure", "error");
    } finally {
      setSaving(false);
    }
  };

  // Quick Add City
  const handleCreateCity = async (e) => {
    e.preventDefault();
    if (!cityModal.name.trim()) return;
    try {
      const created = await groupToursAdminService.createCity({
        name: cityModal.name.trim(),
        state: cityModal.state.trim() || null,
        code: cityModal.code.trim() || null,
        is_active: true,
      });
      showToast(`City "${created.name}" created!`, "success");
      if (onRefreshAux) await onRefreshAux();
      updateFormField("city_id", String(created.id));
      setCityModal({ name: "", state: "", code: "" });
      setQuickAddType(null);
    } catch (err) {
      showToast(err?.response?.data?.detail || err?.message || "Failed to create city", "error");
    }
  };

  // Quick Add Tag
  const handleCreateTag = async (e) => {
    e.preventDefault();
    if (!tagModal.label_en.trim()) return;
    try {
      const slugVal = tagModal.label_en.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
      const created = await groupToursAdminService.createTag({
        slug: slugVal,
        labels: {
          en: tagModal.label_en.trim(),
          ta: tagModal.label_ta.trim() || tagModal.label_en.trim(),
          hi: tagModal.label_hi.trim() || tagModal.label_en.trim(),
        },
        colour: tagModal.colour,
        icon: tagModal.icon || "✨",
        show_in_filter: true,
        show_as_badge: true,
        is_active: true,
      });
      showToast(`Tag "${created.labels?.en || created.slug}" created!`, "success");
      if (onRefreshAux) await onRefreshAux();
      toggleTag(created.id);
      setTagModal({ label_en: "", label_ta: "", label_hi: "", colour: "#10b981", icon: "✨" });
      setQuickAddType(null);
    } catch (err) {
      showToast(err?.response?.data?.detail || err?.message || "Failed to create tag", "error");
    }
  };

  // Quick Add Leader
  const handleCreateLeader = async (e) => {
    e.preventDefault();
    if (!leaderModal.name.trim()) return;
    try {
      const created = await groupToursAdminService.createTourLeader({
        name: leaderModal.name.trim(),
        phone: leaderModal.phone.trim() || null,
        email: leaderModal.email.trim() || null,
        experience_years: parseInt(leaderModal.experience_years, 10) || 1,
        language_ids: leaderModal.language_ids,
        active: true,
      });
      showToast(`Tour leader "${created.name}" created!`, "success");
      if (onRefreshAux) await onRefreshAux();
      updateFormField("tour_leader_id", String(created.id));
      setLeaderModal({ name: "", phone: "", email: "", experience_years: 2, language_ids: [] });
      setQuickAddType(null);
    } catch (err) {
      showToast(err?.response?.data?.detail || err?.message || "Failed to create leader", "error");
    }
  };

  // Selected tour leader info
  const selectedLeader = useMemo(() => {
    if (!form.tour_leader_id) return null;
    return leadersList.find((l) => String(l.id) === String(form.tour_leader_id)) || null;
  }, [form.tour_leader_id, leadersList]);

  // Selected city info
  const selectedCityName = useMemo(() => {
    if (form.city_id) {
      const c = citiesList.find((item) => String(item.id) === String(form.city_id));
      if (c) return c.name;
    }
    return form.departure_city || "Chennai";
  }, [form.city_id, form.departure_city, citiesList]);

  // Selected tags objects
  const selectedTagObjects = useMemo(() => {
    const ids = form.tag_ids || [];
    return tagsList.filter((t) => ids.includes(t.id));
  }, [form.tag_ids, tagsList]);

  // Computed departure object for the Live Card Preview
  const previewDeparture = useMemo(() => {
    const regularPaise = Math.round((parseFloat(form.price) || 25000) * 100);
    const earlyPaise = form.early_bird_price ? Math.round(parseFloat(form.early_bird_price) * 100) : null;
    const isEarlyBirdActive = Boolean(
      earlyPaise &&
      earlyPaise < regularPaise &&
      (!form.early_bird_until || new Date(form.early_bird_until) >= new Date().setHours(0, 0, 0, 0))
    );

    const cap = parseInt(form.capacity, 10) || 30;
    const booked = editingDeparture?.booked || 0;
    const seatsLeft = Math.max(0, cap - booked);

    // Build dynamic preview badges matching backend format
    const badges = [];
    if (isEarlyBirdActive) {
      badges.push({ key: "early_bird", label: "Early Bird", colour: "#f59e0b" });
    }
    if (form.featured) {
      badges.push({ key: "featured", label: "Featured", colour: "#8b5cf6" });
    }
    selectedTagObjects.forEach((t) => {
      if (t.show_as_badge) {
        const label = (t.labels && (t.labels[lang] || t.labels.en)) || t.slug;
        badges.push({ key: t.slug, label, colour: t.colour || "#0d9488" });
      }
    });

    const statusVal = form.sales_closed
      ? "CLOSED"
      : editingDeparture?.status || (seatsLeft === 0 ? "SOLD_OUT" : "OPEN");

    return {
      id: departureId || 9999,
      package: selectedPackage
        ? {
            ...selectedPackage,
            destination:
              typeof selectedPackage.destination === "object" && selectedPackage.destination !== null
                ? selectedPackage.destination.name || ""
                : selectedPackage.destination || "",
          }
        : {
            id: 0,
            title: "Selected Package Title",
            slug: "tour-preview",
            cover_image: "",
            days: 5,
            nights: 4,
            destination: "Destination",
          },
      start_date: form.start_date || "2026-12-22",
      end_date: form.end_date || "2026-12-27",
      city: selectedCityName,
      departure_city: selectedCityName,
      price: isEarlyBirdActive ? earlyPaise : regularPaise,
      price_from: isEarlyBirdActive ? earlyPaise : regularPaise,
      original_price: isEarlyBirdActive ? regularPaise : null,
      seats_left: seatsLeft,
      capacity: cap,
      status: statusVal,
      featured: Boolean(form.featured),
      hidden: Boolean(form.hidden),
      tour_leader: selectedLeader
        ? {
            name: selectedLeader.name,
            photo: selectedLeader.photo,
            languages: selectedLeader.spoken_languages?.map((l) => l.name) || selectedLeader.languages || [],
          }
        : null,
      badges,
      tags: selectedTagObjects.map((t) => t.slug),
    };
  }, [
    form,
    departureId,
    editingDeparture,
    selectedPackage,
    selectedCityName,
    selectedLeader,
    selectedTagObjects,
    lang,
  ]);

  if (!isOpen) return null;

  return (
    <div className={styles.overlay} onClick={handleRequestClose}>
      <div className={styles.drawer} onClick={(e) => e.stopPropagation()}>
        {/* HEADER */}
        <div className={styles.header}>
          <div>
            <h2 className={styles.headerTitle}>
              {departureId ? `Edit Departure #${departureId}` : "Add New Departure"}
            </h2>
            <p className={styles.headerSubtitle}>
              {selectedPackage ? selectedPackage.title : "Configure dates, pricing, capacity, and live preview"}
            </p>
          </div>
          <button
            type="button"
            className={styles.closeBtn}
            onClick={handleRequestClose}
            aria-label="Close form"
            title="Close drawer"
          >
            ✕
          </button>
        </div>

        {/* BODY */}
        <div className={styles.body}>
          {loading ? (
            <div style={{ padding: "60px 0", textAlign: "center", color: "#64748b" }}>
              Loading departure details...
            </div>
          ) : (
            <>
              {/* LEFT COLUMN: FORM SECTIONS */}
              <div className={styles.formCol}>
                {/* 1. PACKAGE & DATES */}
                <div className={styles.sectionCard}>
                  <div className={styles.sectionHeader}>
                    <h3 className={styles.sectionTitle}>📦 Package & Schedule</h3>
                    <span className={styles.sectionCaption}>Fixed group tour departure dates</span>
                  </div>

                  <div className={styles.formGroup} style={{ marginBottom: 14 }}>
                    <label className={styles.label}>
                      Package <span className={styles.required}>*</span>
                    </label>
                    <div className={styles.comboWrap} ref={packagePickerRef}>
                      <button
                        type="button"
                        aria-haspopup="listbox"
                        aria-expanded={packageDropdownOpen}
                        className={`${styles.comboTrigger} ${packageDropdownOpen ? styles.comboTriggerOpen : ""} ${errors.package_id ? styles.inputError : ""}`}
                        onClick={() => setPackageDropdownOpen((prev) => !prev)}
                      >
                        {selectedPackage ? (
                          <span className={styles.comboSelectedContent}>
                            <span className={styles.comboSelectedTitle}>{selectedPackage.title}</span>
                            <span className={styles.comboSelectedMeta}>
                              {getPackageMeta(selectedPackage).days}D / {getPackageMeta(selectedPackage).nights}N · Base {formatINR(selectedPackage.base_price)}
                            </span>
                          </span>
                        ) : (
                          <span className={styles.comboPlaceholder}>-- Choose a published package --</span>
                        )}
                        <svg
                          className={`${styles.comboChevron} ${packageDropdownOpen ? styles.comboChevronOpen : ""}`}
                          width="16"
                          height="16"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <polyline points="6 9 12 15 18 9" />
                        </svg>
                      </button>

                      {packageDropdownOpen && (
                        <div className={styles.comboDropdown}>
                          <div className={styles.comboSearchBox}>
                            <svg
                              className={styles.comboSearchIcon}
                              width="15"
                              height="15"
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
                              ref={packageSearchInputRef}
                              type="text"
                              className={styles.comboSearchInput}
                              placeholder="Search package title or destination..."
                              value={packageSearch}
                              onChange={(e) => setPackageSearch(e.target.value)}
                            />
                            {packageSearch && (
                              <button
                                type="button"
                                className={styles.comboClearBtn}
                                aria-label="Clear search"
                                onClick={() => {
                                  setPackageSearch("");
                                  packageSearchInputRef.current?.focus();
                                }}
                              >
                                ×
                              </button>
                            )}
                          </div>

                          <div className={styles.comboList} role="listbox">
                            {filteredPackages.length === 0 ? (
                              <div className={styles.comboEmpty}>No matching packages</div>
                            ) : (
                              filteredPackages.map((pkg) => {
                                const { days, nights } = getPackageMeta(pkg);
                                const isSelected = String(pkg.id) === String(form.package_id);
                                return (
                                  <button
                                    key={pkg.id}
                                    type="button"
                                    role="option"
                                    aria-selected={isSelected}
                                    className={`${styles.comboOption} ${isSelected ? styles.comboOptionSelected : ""}`}
                                    onClick={() => {
                                      selectPackageById(String(pkg.id));
                                      setPackageDropdownOpen(false);
                                      setPackageSearch("");
                                    }}
                                  >
                                    <div className={styles.comboOptionMain}>
                                      <span className={styles.comboOptionTitle}>{pkg.title}</span>
                                      <span className={styles.comboOptionMeta}>
                                        {days}D / {nights}N · Base {formatINR(pkg.base_price)}
                                      </span>
                                    </div>
                                    {isSelected && (
                                      <svg
                                        className={styles.comboCheck}
                                        width="16"
                                        height="16"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2.5"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        aria-hidden="true"
                                      >
                                        <polyline points="20 6 9 17 4 12" />
                                      </svg>
                                    )}
                                  </button>
                                );
                              })
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                    {errors.package_id && <span className={styles.errorText}>{errors.package_id}</span>}
                  </div>

                  <div className={styles.grid2}>
                    <div className={styles.formGroup}>
                      <label className={styles.label}>
                        Start Date <span className={styles.required}>*</span>
                      </label>
                      <input
                        type="date"
                        className={`${styles.input} ${errors.start_date ? styles.inputError : ""}`}
                        value={form.start_date}
                        onChange={handleStartDateChange}
                      />
                      {errors.start_date && <span className={styles.errorText}>{errors.start_date}</span>}
                    </div>

                    <div className={styles.formGroup}>
                      <div className={styles.labelRow}>
                        <label className={styles.label}>
                          End Date <span className={styles.required}>*</span>
                        </label>
                        <span style={{ fontSize: "0.75rem", color: "#64748b" }}>Auto-calculated</span>
                      </div>
                      <input
                        type="date"
                        className={`${styles.input} ${errors.end_date ? styles.inputError : ""}`}
                        value={form.end_date}
                        onChange={(e) => updateFormField("end_date", e.target.value)}
                      />
                      {errors.end_date && <span className={styles.errorText}>{errors.end_date}</span>}
                    </div>
                  </div>
                </div>

                {/* 2. DEPARTURE CITY & CAPACITY */}
                <div className={styles.sectionCard}>
                  <div className={styles.sectionHeader}>
                    <h3 className={styles.sectionTitle}>🏙️ Departure City & Capacity</h3>
                  </div>

                  <div className={styles.grid3}>
                    <div className={styles.formGroup}>
                      <div className={styles.labelRow}>
                        <label className={styles.label}>
                          Departs From <span className={styles.required}>*</span>
                        </label>
                        <button
                          type="button"
                          className={styles.quickAddBtn}
                          onClick={() => setQuickAddType("city")}
                        >
                          + New city
                        </button>
                      </div>
                      <select
                        className={`${styles.select} ${errors.city_id ? styles.inputError : ""}`}
                        value={form.city_id}
                        onChange={(e) => updateFormField("city_id", e.target.value)}
                      >
                        <option value="">-- Select City --</option>
                        {citiesList.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name} {c.code ? `(${c.code})` : ""}
                          </option>
                        ))}
                      </select>
                      {errors.city_id && <span className={styles.errorText}>{errors.city_id}</span>}
                    </div>

                    <div className={styles.formGroup}>
                      <label className={styles.label}>
                        Total Capacity <span className={styles.required}>*</span>
                      </label>
                      <input
                        type="number"
                        min="1"
                        max="200"
                        className={`${styles.input} ${errors.capacity ? styles.inputError : ""}`}
                        value={form.capacity}
                        onChange={(e) => updateFormField("capacity", e.target.value)}
                      />
                      {errors.capacity && <span className={styles.errorText}>{errors.capacity}</span>}
                    </div>

                    <div className={styles.formGroup}>
                      <label className={styles.label}>
                        Min Group Size <span className={styles.required}>*</span>
                      </label>
                      <input
                        type="number"
                        min="1"
                        max="200"
                        className={`${styles.input} ${errors.min_group_size ? styles.inputError : ""}`}
                        value={form.min_group_size}
                        onChange={(e) => updateFormField("min_group_size", e.target.value)}
                      />
                      {errors.min_group_size && <span className={styles.errorText}>{errors.min_group_size}</span>}
                    </div>
                  </div>
                </div>

                {/* 3. PRICING & EARLY BIRD */}
                <div className={styles.sectionCard}>
                  <div className={styles.sectionHeader}>
                    <h3 className={styles.sectionTitle}>💰 Pricing & Early Bird</h3>
                    <span className={styles.sectionCaption}>In Indian Rupees (₹) per traveller</span>
                  </div>

                  <div className={styles.grid3}>
                    <div className={styles.formGroup}>
                      <label className={styles.label}>
                        Standard Price (₹) <span className={styles.required}>*</span>
                      </label>
                      <input
                        type="number"
                        step="100"
                        placeholder="e.g. 19999"
                        className={`${styles.input} ${errors.price ? styles.inputError : ""}`}
                        value={form.price}
                        onChange={(e) => updateFormField("price", e.target.value)}
                      />
                      {errors.price && <span className={styles.errorText}>{errors.price}</span>}
                    </div>

                    <div className={styles.formGroup}>
                      <label className={styles.label}>Early Bird Price (₹)</label>
                      <input
                        type="number"
                        step="100"
                        placeholder="e.g. 17999"
                        className={`${styles.input} ${errors.early_bird_price ? styles.inputError : ""}`}
                        value={form.early_bird_price}
                        onChange={(e) => updateFormField("early_bird_price", e.target.value)}
                      />
                      {errors.early_bird_price && <span className={styles.errorText}>{errors.early_bird_price}</span>}
                    </div>

                    <div className={styles.formGroup}>
                      <label className={styles.label}>Early Bird Valid Until</label>
                      <input
                        type="date"
                        className={`${styles.input} ${errors.early_bird_until ? styles.inputError : ""}`}
                        value={form.early_bird_until}
                        onChange={(e) => updateFormField("early_bird_until", e.target.value)}
                      />
                      {errors.early_bird_until && <span className={styles.errorText}>{errors.early_bird_until}</span>}
                    </div>
                  </div>

                  {savingsCalculation && (
                    <div className={styles.savingsBadge}>
                      ⚡ Early bird saves ₹{savingsCalculation.diff.toLocaleString("en-IN")} ({savingsCalculation.pct}% off)
                    </div>
                  )}
                </div>

                {/* 4. PRICE BY ROOM / OCCUPANCY */}
                <div className={styles.sectionCard}>
                  <div className={styles.sectionHeader}>
                    <div>
                      <h3 className={styles.sectionTitle}>🛏️ Price by Room / Occupancy</h3>
                      <p className={styles.sectionCaption} style={{ margin: "2px 0 0" }}>
                        Leave empty if not offered. Unset prices are stored as NULL (never ₹0).
                      </p>
                    </div>
                  </div>

                  <div className={styles.grid3} style={{ marginBottom: 12 }}>
                    <div className={styles.formGroup}>
                      <label className={styles.label}>Twin Sharing (₹)</label>
                      <input
                        type="number"
                        step="100"
                        placeholder="e.g. 19999"
                        className={styles.input}
                        value={form.room_twin}
                        onChange={(e) => updateFormField("room_twin", e.target.value)}
                      />
                    </div>

                    <div className={styles.formGroup}>
                      <label className={styles.label}>Triple Sharing (₹)</label>
                      <input
                        type="number"
                        step="100"
                        placeholder="e.g. 18500"
                        className={styles.input}
                        value={form.room_triple}
                        onChange={(e) => updateFormField("room_triple", e.target.value)}
                      />
                    </div>

                    <div className={styles.formGroup}>
                      <label className={styles.label}>Single Supplement (₹)</label>
                      <input
                        type="number"
                        step="100"
                        placeholder="e.g. 5000"
                        className={styles.input}
                        value={form.room_single_supplement}
                        onChange={(e) => updateFormField("room_single_supplement", e.target.value)}
                      />
                    </div>
                  </div>

                  <div className={styles.grid2}>
                    <div className={styles.formGroup}>
                      <label className={styles.label}>Child with Bed (₹)</label>
                      <input
                        type="number"
                        step="100"
                        placeholder="e.g. 14000"
                        className={styles.input}
                        value={form.room_child_with_bed}
                        onChange={(e) => updateFormField("room_child_with_bed", e.target.value)}
                      />
                    </div>

                    <div className={styles.formGroup}>
                      <label className={styles.label}>Child without Bed (₹)</label>
                      <input
                        type="number"
                        step="100"
                        placeholder="e.g. 9000"
                        className={styles.input}
                        value={form.room_child_no_bed}
                        onChange={(e) => updateFormField("room_child_no_bed", e.target.value)}
                      />
                    </div>
                  </div>
                </div>

                {/* 5. TRANSPORT & PICKUP */}
                <div className={styles.sectionCard}>
                  <div className={styles.sectionHeader}>
                    <h3 className={styles.sectionTitle}>✈️ Transportation & Pickup</h3>
                  </div>

                  <div className={styles.grid2} style={{ marginBottom: 12 }}>
                    <div className={styles.formGroup}>
                      <label className={styles.label}>Transport Mode</label>
                      <select
                        className={styles.select}
                        value={form.transport_mode}
                        onChange={(e) => updateFormField("transport_mode", e.target.value)}
                      >
                        <option value="flight">Flight</option>
                        <option value="train">Train</option>
                        <option value="bus">AC Volvo Bus</option>
                        <option value="cruise">Cruise / Ferry</option>
                        <option value="self">Self-drive / Direct</option>
                      </select>
                    </div>

                    <div className={styles.formGroup} style={{ justifyContent: "center" }}>
                      <div className={styles.switchRow} style={{ borderBottom: "none", padding: "4px 0" }}>
                        <div className={styles.switchInfo}>
                          <span className={styles.switchLabel}>Flight Included</span>
                          <span className={styles.switchDesc}>Airfare is part of the package price</span>
                        </div>
                        <label className={styles.toggleSwitch}>
                          <input
                            type="checkbox"
                            checked={form.flight_included}
                            onChange={(e) => updateFormField("flight_included", e.target.checked)}
                          />
                          <span className={styles.slider} />
                        </label>
                      </div>
                    </div>
                  </div>

                  <div className={styles.grid2}>
                    <div className={styles.formGroup}>
                      <label className={styles.label}>Pickup Point</label>
                      <input
                        type="text"
                        placeholder="e.g. Chennai Domestic Airport Gate 3"
                        className={styles.input}
                        value={form.pickup_point}
                        onChange={(e) => updateFormField("pickup_point", e.target.value)}
                      />
                    </div>

                    <div className={styles.formGroup}>
                      <label className={styles.label}>Pickup Time</label>
                      <input
                        type="text"
                        placeholder="e.g. 06:30 AM"
                        className={styles.input}
                        value={form.pickup_time}
                        onChange={(e) => updateFormField("pickup_time", e.target.value)}
                      />
                    </div>
                  </div>
                </div>

                {/* 6. TAGS & TOUR LEADER */}
                <div className={styles.sectionCard}>
                  <div className={styles.sectionHeader}>
                    <h3 className={styles.sectionTitle}>🏷️ Tags & Tour Leader</h3>
                  </div>

                  {/* Tags */}
                  <div className={styles.formGroup} style={{ marginBottom: 16 }}>
                    <div className={styles.labelRow}>
                      <label className={styles.label}>Tour Tags (Multi-select)</label>
                      <button
                        type="button"
                        className={styles.quickAddBtn}
                        onClick={() => setQuickAddType("tag")}
                      >
                        + New tag
                      </button>
                    </div>
                    <div className={styles.tagChipsWrap}>
                      {tagsList.map((tagItem) => {
                        const isSelected = form.tag_ids?.includes(tagItem.id);
                        const label = (tagItem.labels && (tagItem.labels[lang] || tagItem.labels.en)) || tagItem.slug;
                        return (
                          <button
                            key={tagItem.id}
                            type="button"
                            className={`${styles.tagChip} ${isSelected ? styles.tagChipSelected : ""}`}
                            style={{
                              borderColor: isSelected ? tagItem.colour || "#0d9488" : "#cbd5e1",
                              background: isSelected ? `${tagItem.colour || "#0d9488"}18` : "#f8fafc",
                              color: isSelected ? tagItem.colour || "#0d9488" : "#475569",
                            }}
                            onClick={() => toggleTag(tagItem.id)}
                          >
                            <span>{tagItem.icon || "•"}</span>
                            <span>{label}</span>
                            {isSelected && <span>✓</span>}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Tour Leader */}
                  <div className={styles.formGroup}>
                    <div className={styles.labelRow}>
                      <label className={styles.label}>Tour Leader</label>
                      <button
                        type="button"
                        className={styles.quickAddBtn}
                        onClick={() => setQuickAddType("leader")}
                      >
                        + New leader
                      </button>
                    </div>
                    <select
                      className={styles.select}
                      value={form.tour_leader_id}
                      onChange={(e) => updateFormField("tour_leader_id", e.target.value)}
                    >
                      <option value="">-- No Tour Leader Assigned --</option>
                      {leadersList.map((leader) => {
                        const langs = leader.spoken_languages?.map((l) => l.name) || leader.languages || [];
                        const langStr = langs.length > 0 ? ` (${langs.join(", ")})` : "";
                        return (
                          <option key={leader.id} value={leader.id}>
                            {leader.name} {langStr}
                          </option>
                        );
                      })}
                    </select>
                  </div>
                </div>

                {/* 7. VISIBILITY & SALES SETTINGS */}
                <div className={styles.sectionCard}>
                  <div className={styles.sectionHeader}>
                    <h3 className={styles.sectionTitle}>⚙️ Status & Switches</h3>
                  </div>

                  <div className={styles.switchRow}>
                    <div className={styles.switchInfo}>
                      <span className={styles.switchLabel}>⭐ Featured Departure</span>
                      <span className={styles.switchDesc}>Pins departure to top of lists & highlights it</span>
                    </div>
                    <label className={styles.toggleSwitch}>
                      <input
                        type="checkbox"
                        checked={form.featured}
                        onChange={(e) => updateFormField("featured", e.target.checked)}
                      />
                      <span className={styles.slider} />
                    </label>
                  </div>

                  <div className={styles.switchRow}>
                    <div className={styles.switchInfo}>
                      <span className={styles.switchLabel}>🚫 Hide from Website</span>
                      <span className={styles.switchDesc}>Keeps departure hidden from travellers</span>
                    </div>
                    <label className={styles.toggleSwitch}>
                      <input
                        type="checkbox"
                        checked={form.hidden}
                        onChange={(e) => updateFormField("hidden", e.target.checked)}
                      />
                      <span className={styles.slider} />
                    </label>
                  </div>

                  <div className={styles.switchRow}>
                    <div className={styles.switchInfo}>
                      <span className={styles.switchLabel}>🔒 Close Sales</span>
                      <span className={styles.switchDesc}>Prevents further bookings while keeping details visible</span>
                    </div>
                    <label className={styles.toggleSwitch}>
                      <input
                        type="checkbox"
                        checked={form.sales_closed}
                        onChange={(e) => updateFormField("sales_closed", e.target.checked)}
                      />
                      <span className={styles.slider} />
                    </label>
                  </div>
                </div>

                {/* 8. INTERNAL NOTES */}
                <div className={styles.sectionCard}>
                  <div className={styles.sectionHeader}>
                    <h3 className={styles.sectionTitle}>📝 Internal Notes</h3>
                    <span className={styles.sectionCaption}>Visible only to staff</span>
                  </div>
                  <textarea
                    className={styles.textarea}
                    placeholder="Enter supplier notes, flight block codes, internal reminders..."
                    value={form.internal_notes}
                    onChange={(e) => updateFormField("internal_notes", e.target.value)}
                  />
                </div>
              </div>

              {/* RIGHT COLUMN: LIVE CARD PREVIEW */}
              <div className={styles.previewCol}>
                <div className={styles.previewBox}>
                  <div className={styles.previewTitle}>
                    <span>Live Website Card Preview</span>
                    <span className={styles.previewBadge}>Real-time</span>
                  </div>

                  <div className={styles.previewCardContainer}>
                    <DepartureCard
                      departure={previewDeparture}
                      t={{
                        buttons: { viewDetails: "View Details", reserve: "Reserve", waitlist: "Waitlist" },
                        badges: { soldOut: "Sold Out", fewSeats: "Few Seats Left" },
                      }}
                      config={{
                        display_settings: {
                          show_early_bird_price: true,
                          show_tour_leader: true,
                          show_seats_bar: true,
                          few_seats_threshold: 5,
                        },
                      }}
                    />
                  </div>

                  {/* QUICK STATS */}
                  <div className={styles.quickStats}>
                    <div className={styles.statRow}>
                      <span>Departure ID:</span>
                      <span className={styles.statValue}>{departureId ? `#${departureId}` : "New"}</span>
                    </div>
                    <div className={styles.statRow}>
                      <span>Dates:</span>
                      <span className={styles.statValue}>
                        {form.start_date ? formatDateShort(form.start_date) : "—"} to{" "}
                        {form.end_date ? formatDateShort(form.end_date) : "—"}
                      </span>
                    </div>
                    <div className={styles.statRow}>
                      <span>Departs from:</span>
                      <span className={styles.statValue}>{selectedCityName}</span>
                    </div>
                    <div className={styles.statRow}>
                      <span>Effective Price:</span>
                      <span className={styles.statValue}>
                        ₹{form.price ? parseFloat(form.price).toLocaleString("en-IN") : "0"}
                      </span>
                    </div>
                    <div className={styles.statRow}>
                      <span>Seats Capacity:</span>
                      <span className={styles.statValue}>{form.capacity} seats</span>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>

        {/* FOOTER ACTIONS */}
        <div className={styles.footer}>
          <div className={styles.footerLeft}>
            {departureId && (
              <>
                <button
                  type="button"
                  className={styles.btnSecondary}
                  onClick={handleDuplicate}
                  disabled={saving}
                  title="Clone departure (+7 days)"
                >
                  📋 Duplicate
                </button>
                {editingDeparture?.status !== "CANCELLED" && (
                  <button
                    type="button"
                    className={styles.btnDanger}
                    onClick={() => setQuickAddType("cancel")}
                    disabled={saving}
                  >
                    ✕ Cancel departure
                  </button>
                )}
                <a
                  href={`/group-tours/${departureId}`}
                  target="_blank"
                  rel="noreferrer"
                  className={styles.btnGhost}
                  title="Open public page"
                >
                  🌐 View on website
                </a>
              </>
            )}
          </div>

          <div className={styles.footerRight}>
            <button
              type="button"
              className={styles.btnSecondary}
              onClick={handleRequestClose}
              disabled={saving}
            >
              Cancel
            </button>
            {!departureId && (
              <button
                type="button"
                className={styles.btnSecondary}
                onClick={() => handleSave(true)}
                disabled={saving}
              >
                Save & add another
              </button>
            )}
            <button
              type="button"
              className={styles.btnPrimary}
              onClick={() => handleSave(false)}
              disabled={saving}
            >
              {saving ? "Saving..." : departureId ? "Save Changes" : "Save Departure"}
            </button>
          </div>
        </div>
      </div>

      {/* QUICK ADD CITY MODAL */}
      {quickAddType === "city" && (
        <div className={styles.modalBackdrop} onClick={() => setQuickAddType(null)}>
          <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h4 className={styles.modalTitle}>+ Add Departure City</h4>
              <button type="button" className={styles.closeBtn} onClick={() => setQuickAddType(null)}>✕</button>
            </div>
            <form onSubmit={handleCreateCity}>
              <div className={styles.modalBody}>
                <div className={styles.formGroup}>
                  <label className={styles.label}>City Name <span className={styles.required}>*</span></label>
                  <input
                    type="text"
                    className={styles.input}
                    placeholder="e.g. Bengaluru"
                    value={cityModal.name}
                    onChange={(e) => setCityModal((p) => ({ ...p, name: e.target.value }))}
                    autoFocus
                    required
                  />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.label}>State / Region</label>
                  <input
                    type="text"
                    className={styles.input}
                    placeholder="e.g. Karnataka"
                    value={cityModal.state}
                    onChange={(e) => setCityModal((p) => ({ ...p, state: e.target.value }))}
                  />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.label}>City / Airport Code</label>
                  <input
                    type="text"
                    className={styles.input}
                    placeholder="e.g. BLR"
                    maxLength="5"
                    value={cityModal.code}
                    onChange={(e) => setCityModal((p) => ({ ...p, code: e.target.value }))}
                  />
                </div>
              </div>
              <div className={styles.modalFooter}>
                <button type="button" className={styles.btnSecondary} onClick={() => setQuickAddType(null)}>Cancel</button>
                <button type="submit" className={styles.btnPrimary}>Create City</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* QUICK ADD TAG MODAL */}
      {quickAddType === "tag" && (
        <div className={styles.modalBackdrop} onClick={() => setQuickAddType(null)}>
          <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h4 className={styles.modalTitle}>+ Add Tour Tag</h4>
              <button type="button" className={styles.closeBtn} onClick={() => setQuickAddType(null)}>✕</button>
            </div>
            <form onSubmit={handleCreateTag}>
              <div className={styles.modalBody}>
                <div className={styles.formGroup}>
                  <label className={styles.label}>Tag Name (English) <span className={styles.required}>*</span></label>
                  <input
                    type="text"
                    className={styles.input}
                    placeholder="e.g. Women Only, Family Friendly"
                    value={tagModal.label_en}
                    onChange={(e) => setTagModal((p) => ({ ...p, label_en: e.target.value }))}
                    autoFocus
                    required
                  />
                </div>
                <div className={styles.grid2}>
                  <div className={styles.formGroup}>
                    <label className={styles.label}>Tamil Label</label>
                    <input
                      type="text"
                      className={styles.input}
                      placeholder="e.g. பெண்கள் மட்டும்"
                      value={tagModal.label_ta}
                      onChange={(e) => setTagModal((p) => ({ ...p, label_ta: e.target.value }))}
                    />
                  </div>
                  <div className={styles.formGroup}>
                    <label className={styles.label}>Hindi Label</label>
                    <input
                      type="text"
                      className={styles.input}
                      placeholder="e.g. केवल महिलाएं"
                      value={tagModal.label_hi}
                      onChange={(e) => setTagModal((p) => ({ ...p, label_hi: e.target.value }))}
                    />
                  </div>
                </div>
                <div className={styles.grid2}>
                  <div className={styles.formGroup}>
                    <label className={styles.label}>Tag Color</label>
                    <input
                      type="color"
                      className={styles.input}
                      style={{ height: 40, padding: 2 }}
                      value={tagModal.colour}
                      onChange={(e) => setTagModal((p) => ({ ...p, colour: e.target.value }))}
                    />
                  </div>
                  <div className={styles.formGroup}>
                    <label className={styles.label}>Icon (Emoji)</label>
                    <input
                      type="text"
                      className={styles.input}
                      placeholder="e.g. 👩, 🏖️, 🛕"
                      value={tagModal.icon}
                      onChange={(e) => setTagModal((p) => ({ ...p, icon: e.target.value }))}
                    />
                  </div>
                </div>
              </div>
              <div className={styles.modalFooter}>
                <button type="button" className={styles.btnSecondary} onClick={() => setQuickAddType(null)}>Cancel</button>
                <button type="submit" className={styles.btnPrimary}>Create Tag</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* QUICK ADD LEADER MODAL */}
      {quickAddType === "leader" && (
        <div className={styles.modalBackdrop} onClick={() => setQuickAddType(null)}>
          <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h4 className={styles.modalTitle}>+ Add Tour Leader</h4>
              <button type="button" className={styles.closeBtn} onClick={() => setQuickAddType(null)}>✕</button>
            </div>
            <form onSubmit={handleCreateLeader}>
              <div className={styles.modalBody}>
                <div className={styles.formGroup}>
                  <label className={styles.label}>Full Name <span className={styles.required}>*</span></label>
                  <input
                    type="text"
                    className={styles.input}
                    placeholder="e.g. Vikram Sethi"
                    value={leaderModal.name}
                    onChange={(e) => setLeaderModal((p) => ({ ...p, name: e.target.value }))}
                    autoFocus
                    required
                  />
                </div>
                <div className={styles.grid2}>
                  <div className={styles.formGroup}>
                    <label className={styles.label}>Phone</label>
                    <input
                      type="tel"
                      className={styles.input}
                      placeholder="+91 9876543210"
                      value={leaderModal.phone}
                      onChange={(e) => setLeaderModal((p) => ({ ...p, phone: e.target.value }))}
                    />
                  </div>
                  <div className={styles.formGroup}>
                    <label className={styles.label}>Experience (Years)</label>
                    <input
                      type="number"
                      min="0"
                      className={styles.input}
                      value={leaderModal.experience_years}
                      onChange={(e) => setLeaderModal((p) => ({ ...p, experience_years: e.target.value }))}
                    />
                  </div>
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.label}>Email</label>
                  <input
                    type="email"
                    className={styles.input}
                    placeholder="leader@roamyvibes.com"
                    value={leaderModal.email}
                    onChange={(e) => setLeaderModal((p) => ({ ...p, email: e.target.value }))}
                  />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.label}>Spoken Languages</label>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 4 }}>
                    {auxLanguages.map((lng) => {
                      const isSel = leaderModal.language_ids.includes(lng.id);
                      return (
                        <button
                          key={lng.id}
                          type="button"
                          className={`${styles.tagChip} ${isSel ? styles.tagChipSelected : ""}`}
                          onClick={() => {
                            setLeaderModal((p) => ({
                              ...p,
                              language_ids: isSel
                                ? p.language_ids.filter((id) => id !== lng.id)
                                : [...p.language_ids, lng.id],
                            }));
                          }}
                        >
                          {lng.name} {isSel && "✓"}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
              <div className={styles.modalFooter}>
                <button type="button" className={styles.btnSecondary} onClick={() => setQuickAddType(null)}>Cancel</button>
                <button type="submit" className={styles.btnPrimary}>Create Leader</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CANCEL DEPARTURE REASON MODAL */}
      {quickAddType === "cancel" && (
        <div className={styles.modalBackdrop} onClick={() => setQuickAddType(null)}>
          <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h4 className={styles.modalTitle} style={{ color: "#b91c1c" }}>Cancel Departure</h4>
              <button type="button" className={styles.closeBtn} onClick={() => setQuickAddType(null)}>✕</button>
            </div>
            <div className={styles.modalBody}>
              <p style={{ margin: 0, fontSize: "0.85rem", color: "#475569" }}>
                Cancelling this departure will mark its status as <strong>CANCELLED</strong>, release any active holds, and notify booked travellers.
              </p>
              <div className={styles.formGroup}>
                <label className={styles.label}>Cancellation Reason <span className={styles.required}>*</span></label>
                <textarea
                  className={styles.textarea}
                  placeholder="e.g. Minimum group size not met, Weather disruption, Operational reasons..."
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  autoFocus
                />
              </div>
            </div>
            <div className={styles.modalFooter}>
              <button type="button" className={styles.btnSecondary} onClick={() => setQuickAddType(null)}>Keep Departure</button>
              <button
                type="button"
                className={styles.btnDanger}
                onClick={handleConfirmCancel}
                disabled={!cancelReason.trim()}
              >
                Confirm Cancellation
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
