import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import Button from "../ui/Button";

const IconBase = ({ size = 16, strokeWidth = 2, className = "", children, ...rest }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={strokeWidth}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    {...rest}
  >
    {children}
  </svg>
);

const ArrowRight = (p) => (
  <IconBase {...p}>
    <path d="M5 12h14" />
    <path d="m12 5 7 7-7 7" />
  </IconBase>
);

const Check = (p) => (
  <IconBase {...p}>
    <path d="M20 6 9 17l-5-5" />
  </IconBase>
);

const Compass = (p) => (
  <IconBase {...p}>
    <circle cx="12" cy="12" r="10" />
    <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" />
  </IconBase>
);

const MessageCircle = (p) => (
  <IconBase {...p}>
    <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" />
  </IconBase>
);

const Phone = (p) => (
  <IconBase {...p}>
    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
  </IconBase>
);

const RotateCcw = (p) => (
  <IconBase {...p}>
    <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
    <path d="M3 3v5h5" />
  </IconBase>
);

const SlidersHorizontal = (p) => (
  <IconBase {...p}>
    <line x1="21" x2="14" y1="4" y2="4" />
    <line x1="10" x2="3" y1="4" y2="4" />
    <line x1="21" x2="12" y1="12" y2="12" />
    <line x1="8" x2="3" y1="12" y2="12" />
    <line x1="21" x2="16" y1="20" y2="20" />
    <line x1="12" x2="3" y1="20" y2="20" />
    <line x1="14" x2="14" y1="2" y2="6" />
    <line x1="8" x2="8" y1="10" y2="14" />
    <line x1="16" x2="16" y1="18" y2="22" />
  </IconBase>
);

const Sparkles = (p) => (
  <IconBase {...p}>
    <path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z" />
  </IconBase>
);

const User = (p) => (
  <IconBase {...p}>
    <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
    <circle cx="12" cy="7" r="4" />
  </IconBase>
);

const X = (p) => (
  <IconBase {...p}>
    <path d="M18 6 6 18" />
    <path d="m6 6 12 12" />
  </IconBase>
);
import PackageCard from "../common/PackageCard";
import ErrorState from "../common/ErrorState";
import { listDestinations, wizardRecommend } from "../../services/package.service";
import { createLead } from "../../services/lead.service";
import { errorMessage } from "../../services/api";
import { THEMES, TRAVELLER_TYPES } from "../../utils/constants";
import {
  buildDestinationIndex,
  classifyDestination,
  pickSurpriseDestination,
  searchCatalogueDestinations,
} from "../../utils/destinationClassifier";
import styles from "./PerfectHolidayWizard.module.css";

const BUDGETS = [
  { l: "Under 25k", v: 25000, min: 0, max: 25000, icon: "💰", subtitle: "Smart Budget Stays & Weekend Breaks" },
  { l: "25k - 50k", v: 50000, min: 25000, max: 50000, icon: "💎", subtitle: "Comfort Hotels, Sightseeing & Transfers" },
  { l: "50k - 1 lakh", v: 100000, min: 50000, max: 100000, icon: "👑", subtitle: "4★ & 5★ Boutique Resorts & Premium Tours" },
  { l: "1 lakh+", v: 300000, min: 100000, max: null, icon: "🌟", subtitle: "First-Class Luxury, Villas & VIP Inclusions" },
];

const DAYS = [
  { l: "3-5 days", v: 4, min: 3, max: 5, icon: "⚡", subtitle: "Quick City Breaks & Weekend Escapes" },
  { l: "6-8 days", v: 7, min: 6, max: 8, icon: "🗓️", subtitle: "Classic Weeklong Leisure Vacation" },
  { l: "9-12 days", v: 10, min: 9, max: 12, icon: "🗺️", subtitle: "Immersive Deep Regional Exploration" },
  { l: "13+ days", v: 14, min: 13, max: null, icon: "🌍", subtitle: "Grand Explorer & Extended Expedition" },
];

const POPULAR_DESTINATIONS = [
  { name: "Bali", icon: "🏝️" },
  { name: "Kerala", icon: "🌴" },
  { name: "Dubai", icon: "🏙️" },
  { name: "Europe", icon: "🏰" },
  { name: "Maldives", icon: "🏖️" },
  { name: "Kashmir", icon: "🏔️" },
  { name: "Thailand", icon: "🛕" },
  { name: "Goa", icon: "🌊" },
];

const THEME_DETAILS = {
  beach: { label: "Beach & Coast", icon: "🏖️" },
  hills: { label: "Hills & Mountains", icon: "⛰️" },
  culture: { label: "Culture & Heritage", icon: "🏛️" },
  adventure: { label: "Adventure & Thrill", icon: "🧗" },
  spiritual: { label: "Spiritual & Temples", icon: "🛕" },
  wildlife: { label: "Wildlife & Safari", icon: "🐅" },
  luxury: { label: "Luxury & Wellness", icon: "🍸" },
  shopping: { label: "Shopping & Cities", icon: "🛍️" },
};

const TRAVELLER_DETAILS = {
  family: { icon: "👨‍👩‍👧‍👦", subtitle: "Comfort resorts with activities for all ages" },
  couple: { icon: "💑", subtitle: "Romantic suites, privacy & candlelit dining" },
  friends: { icon: "👥", subtitle: "Shared villas, vibrant nightlife & adventures" },
  solo: { icon: "🎒", subtitle: "Freedom of discovery, safety & boutique stays" },
  seniors: { icon: "👴👵", subtitle: "Relaxed pacing, assisted transfers & ease" },
};

const STEP_TITLES = [
  "Destination",
  "Trip Type",
  "Companions",
  "Budget per Person",
  "Trip Duration",
  "Experiences",
  "Your Recommendations",
];

const STEPS = 6;

export default function PerfectHolidayWizard({ initialTraveller }) {
  const [step, setStep] = useState(0);
  const [a, setA] = useState({
    destination: "",
    kind: "",
    traveller_type: initialTraveller || "",
    budget_min: null,
    budget_max: null,
    budget_per_person: null,
    days_min: null,
    days_max: null,
    days: null,
    experiences: [],
  });
  const [results, setResults] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [lead, setLead] = useState({ name: "", mobile: "" });
  const [leadBusy, setLeadBusy] = useState(false);
  const [leadError, setLeadError] = useState("");
  const [sent, setSent] = useState(false);

  // Smart destination catalogue & classification state
  const [catalogue, setCatalogue] = useState([]);
  const [catalogueLoading, setCatalogueLoading] = useState(true);
  const [destQuery, setDestQuery] = useState("");
  const [selectedDest, setSelectedDest] = useState(null);
  const [autoClassified, setAutoClassified] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [destError, setDestError] = useState("");
  const [isSurpriseMode, setIsSurpriseMode] = useState(false);

  const wrapperRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    let mounted = true;
    listDestinations({ all: true })
      .then((data) => {
        if (!mounted) return;
        setCatalogue(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        if (mounted) setCatalogue([]);
      })
      .finally(() => {
        if (mounted) setCatalogueLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setDropdownOpen(false);
        setActiveIndex(-1);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const destIndex = useMemo(() => buildDestinationIndex(catalogue), [catalogue]);

  const suggestions = useMemo(
    () => searchCatalogueDestinations(destQuery, destIndex, 8),
    [destQuery, destIndex]
  );

  const applyDestinationSelection = (destOrName) => {
    const classified = classifyDestination(destOrName, destIndex);
    if (!classified.matched) {
      setDestError("We couldn't find that destination in our active catalogue. Please pick a suggestion or clear the input.");
      return false;
    }
    setSelectedDest(classified);
    setDestQuery(classified.destination.name);
    setAutoClassified(true);
    setIsSurpriseMode(false);
    setDestError("");
    setDropdownOpen(false);
    setActiveIndex(-1);
    setA((prev) => ({
      ...prev,
      destination: classified.destination.name,
      kind: classified.kind,
    }));
    return true;
  };

  const clearDestinationSelection = () => {
    setSelectedDest(null);
    setDestQuery("");
    setAutoClassified(false);
    setIsSurpriseMode(false);
    setDestError("");
    setActiveIndex(-1);
    setA((prev) => ({ ...prev, destination: "", kind: "" }));
    if (inputRef.current) inputRef.current.focus();
  };

  const handleSurpriseMe = () => {
    setSelectedDest(null);
    setDestQuery("");
    setAutoClassified(false);
    setIsSurpriseMode(true);
    setDestError("");
    setDropdownOpen(false);
    setActiveIndex(-1);
    setA((prev) => ({
      ...prev,
      destination: "",
      kind: "",
    }));
    setStep(1);
  };

  const handleStep2KindSelect = (chosenKind) => {
    if (isSurpriseMode) {
      const picked = pickSurpriseDestination(destIndex, null, chosenKind);
      if (picked) {
        setSelectedDest(picked);
        setDestQuery(picked.destination.name);
        setA((prev) => ({
          ...prev,
          destination: picked.destination.name,
          kind: chosenKind,
        }));
      } else {
        setA((prev) => ({
          ...prev,
          destination: "",
          kind: chosenKind,
        }));
      }
      setStep(2);
      return;
    }
    pick({ kind: chosenKind });
  };

  const handleDestinationNext = () => {
    const trimmed = destQuery.trim();
    if (!trimmed && !selectedDest) {
      // Allow skipping destination to manually choose Domestic / International
      setDestError("");
      setAutoClassified(false);
      setA((prev) => ({ ...prev, destination: "", kind: "" }));
      setStep(1);
      return;
    }

    if (selectedDest && selectedDest.destination.name.toLowerCase() === trimmed.toLowerCase()) {
      setDestError("");
      setStep(selectedDest.kind ? 2 : 1);
      return;
    }

    // Attempt exact/unambiguous catalogue classification if user typed without clicking
    const classified = classifyDestination(trimmed, destIndex);
    if (classified.matched) {
      setSelectedDest(classified);
      setDestQuery(classified.destination.name);
      setAutoClassified(true);
      setDestError("");
      setDropdownOpen(false);
      setA((prev) => ({
        ...prev,
        destination: classified.destination.name,
        kind: classified.kind,
      }));
      setStep(2);
      return;
    }

    setDestError(
      "Please select a valid destination from the suggestions, or clear the field to choose Domestic / International."
    );
    setDropdownOpen(true);
  };

  const pick = (patch, advance = true) => {
    setA((prev) => ({ ...prev, ...patch }));
    if (advance) setStep((s) => s + 1);
  };

  const toggleTheme = (t) => {
    setA((prev) => ({
      ...prev,
      experiences: prev.experiences.includes(t)
        ? prev.experiences.filter((x) => x !== t)
        : [...prev.experiences, t],
    }));
  };

  const leadBoxRef = useRef(null);
  const leadNameInputRef = useRef(null);

  const runRecommend = async (stateSnapshot, surpriseOverride = isSurpriseMode) => {
    setBusy(true);
    setError("");
    try {
      const data = await wizardRecommend({
        ...stateSnapshot,
        destination: stateSnapshot.destination || null,
        kind: stateSnapshot.kind || null,
        traveller_type: stateSnapshot.traveller_type || null,
        is_surprise: surpriseOverride,
      });
      setResults(data);
      setStep(STEPS);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const find = async () => {
    await runRecommend(a, isSurpriseMode);
  };

  const handleRemoveChip = async (chipKey, value = null) => {
    let nextA = { ...a };
    let nextSurprise = isSurpriseMode;
    if (chipKey === "destination") {
      nextA.destination = "";
      setSelectedDest(null);
      setDestQuery("");
      setAutoClassified(false);
      nextSurprise = false;
      setIsSurpriseMode(false);
    } else if (chipKey === "kind") {
      nextA.kind = "";
    } else if (chipKey === "traveller_type") {
      nextA.traveller_type = "";
    } else if (chipKey === "budget") {
      nextA.budget_min = null;
      nextA.budget_max = null;
      nextA.budget_per_person = null;
    } else if (chipKey === "days") {
      nextA.days_min = null;
      nextA.days_max = null;
      nextA.days = null;
    } else if (chipKey === "experience") {
      nextA.experiences = (nextA.experiences || []).filter((x) => x !== value);
    }
    setA(nextA);
    setSent(false);
    await runRecommend(nextA, nextSurprise);
  };

  const getPlannerSummary = () => {
    const exactList = Array.isArray(results) ? results : (results?.exact_matches || []);
    const closeList = Array.isArray(results) ? [] : (results?.close_matches || []);
    const budgetObj = BUDGETS.find((b) => b.v === a.budget_per_person);
    const daysObj = DAYS.find((d) => d.v === a.days);
    const travObj = TRAVELLER_TYPES.find((t) => t.value === a.traveller_type);
    const expLabels = (a.experiences || []).map((e) => THEME_DETAILS[e]?.label || e);

    return {
      destination: a.destination || (a.kind === "domestic" ? "Domestic (India)" : a.kind === "international" ? "International" : "Any Destination"),
      kind: a.kind || null,
      companion: travObj?.label || a.traveller_type || "Any",
      budget: budgetObj?.l || (a.budget_per_person ? `Up to ₹${a.budget_per_person.toLocaleString("en-IN")}` : "Flexible"),
      duration: daysObj?.l || (a.days ? `${a.days} days` : "Flexible"),
      experiences: expLabels,
      matchedCount: exactList.length + closeList.length,
      exactCount: exactList.length,
      closeCount: closeList.length,
      matchedPackages: [...exactList, ...closeList].map((p) => p.title),
    };
  };

  const sendLead = async (e) => {
    e.preventDefault();
    setLeadError("");
    const cleanName = lead.name.trim();
    const digits = lead.mobile.replace(/\D/g, "");
    if (!cleanName) {
      setLeadError("Please enter your full name.");
      return;
    }
    if (digits.length < 10) {
      setLeadError("Please enter a valid 10-digit WhatsApp mobile number.");
      return;
    }

    const summary = getPlannerSummary();
    const formattedMsg = [
      `Planner Enquiry: ${summary.destination}`,
      `Companion: ${summary.companion}`,
      `Budget: ${summary.budget}`,
      `Duration: ${summary.duration}`,
      summary.experiences.length ? `Experiences: ${summary.experiences.join(", ")}` : null,
      `Matched Packages: ${summary.matchedCount}`,
    ]
      .filter(Boolean)
      .join(" | ");

    setLeadBusy(true);
    try {
      await createLead({
        name: cleanName,
        mobile: lead.mobile.trim(),
        destination: a.destination || null,
        source: "WIZARD",
        consent: true,
        notes: formattedMsg,
        extra: { wizard: a, plannerSummary: summary },
      });
      setSent(true);
    } catch (ex) {
      setLeadError(errorMessage(ex));
    } finally {
      setLeadBusy(false);
    }
  };

  const reset = () => {
    setStep(0);
    setResults(null);
    setSent(false);
    setSelectedDest(null);
    setDestQuery("");
    setAutoClassified(false);
    setIsSurpriseMode(false);
    setDestError("");
    setDropdownOpen(false);
    setActiveIndex(-1);
    setA({
      destination: "",
      kind: "",
      traveller_type: "",
      budget_min: null,
      budget_max: null,
      budget_per_person: null,
      days_min: null,
      days_max: null,
      days: null,
      experiences: [],
    });
  };

  const hasSkippedTripType = Boolean(autoClassified && !isSurpriseMode && step !== 1);
  const visibleSteps = hasSkippedTripType ? [0, 2, 3, 4, 5] : [0, 1, 2, 3, 4, 5];
  const visibleStepIndex = Math.max(0, visibleSteps.indexOf(step));
  const totalVisibleSteps = visibleSteps.length;
  const progressPct = Math.round(((visibleStepIndex + 1) / totalVisibleSteps) * 100);

  return (
    <div className={styles.wizardContainer} id="wizard-box">
      {/* ── Top Header ────────────────────────────────────────── */}
      <div className={styles.wizardHeader}>
        <div className={styles.wizardBadge}>
          <span>✦</span>
          <span>Roamy Vibes • Smart Holiday Planner</span>
        </div>
        <h2 className={styles.wizardTitle}>
          Find Your <span className={styles.wizardTitleAccent}>Perfect Holiday</span>
        </h2>
        <p className={styles.wizardSubtitle}>
          Answer a few quick questions to receive curated luxury travel packages with transparent pricing and bespoke itineraries.
        </p>
      </div>

      {/* ── Animated Progress Tracker ─────────────────────────── */}
      {step < STEPS && (
        <div className={styles.progressSection} aria-label="Wizard progress">
          <div className={styles.stepMetaRow}>
            <span className={styles.stepCounter}>
              Step {visibleStepIndex + 1} of {totalVisibleSteps}
            </span>
            <span className={styles.stepName}>{STEP_TITLES[step]}</span>
          </div>
          <div className={styles.progressTrack} role="progressbar" aria-valuenow={progressPct} aria-valuemin="0" aria-valuemax="100">
            <div className={styles.progressBar} style={{ width: `${progressPct}%` }} />
          </div>
        </div>
      )}

      {error && <ErrorState message={error} />}

      {/* ── STEP 0: DESTINATION ─────────────────────────────────── */}
      {step === 0 && (
        <div className={styles.questionBox}>
          <h3 className={styles.questionTitle}>
            <span className={styles.questionIcon} aria-hidden="true">📍</span>
            Where do you want to go?
          </h3>

          <div className={styles.autocompleteContainer} ref={wrapperRef}>
            <div className={styles.inputWrapper}>
              <span className={styles.searchIcon} aria-hidden="true">🔍</span>
              <input
                ref={inputRef}
                className={`${styles.destInput} ${destError ? styles.destInputError : ""}`}
                placeholder={
                  catalogueLoading
                    ? "Loading curated destinations..."
                    : "Search city, state, or country (e.g. Kerala, Dubai, Bali, Kashmir)..."
                }
                value={destQuery}
                onFocus={() => setDropdownOpen(true)}
                onChange={(e) => {
                  const val = e.target.value;
                  setDestQuery(val);
                  setDestError("");
                  setDropdownOpen(true);
                  setActiveIndex(-1);
                  if (!val.trim()) {
                    setSelectedDest(null);
                    setAutoClassified(false);
                    setA((prev) => ({ ...prev, destination: "", kind: "" }));
                  } else if (
                    selectedDest &&
                    val.trim().toLowerCase() !== selectedDest.destination.name.toLowerCase()
                  ) {
                    setSelectedDest(null);
                    setAutoClassified(false);
                    setA((prev) => ({ ...prev, destination: val, kind: "" }));
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown") {
                    e.preventDefault();
                    setDropdownOpen(true);
                    setActiveIndex((idx) => (suggestions.length ? (idx + 1) % suggestions.length : -1));
                  } else if (e.key === "ArrowUp") {
                    e.preventDefault();
                    setDropdownOpen(true);
                    setActiveIndex((idx) =>
                      suggestions.length ? (idx <= 0 ? suggestions.length - 1 : idx - 1) : -1
                    );
                  } else if (e.key === "Escape") {
                    setDropdownOpen(false);
                    setActiveIndex(-1);
                  } else if (e.key === "Enter") {
                    e.preventDefault();
                    if (dropdownOpen && activeIndex >= 0 && suggestions[activeIndex]) {
                      applyDestinationSelection(suggestions[activeIndex]);
                    } else {
                      handleDestinationNext();
                    }
                  }
                }}
                role="combobox"
                aria-autocomplete="list"
                aria-expanded={dropdownOpen && suggestions.length > 0}
                aria-controls="wizard-dest-listbox"
                aria-label="Destination preference"
              />
              {destQuery && (
                <button
                  type="button"
                  className={styles.clearInputBtn}
                  onClick={clearDestinationSelection}
                  aria-label="Clear destination"
                  title="Clear destination"
                >
                  ✕
                </button>
              )}
            </div>

            {dropdownOpen && suggestions.length > 0 && (
              <ul
                id="wizard-dest-listbox"
                role="listbox"
                className={styles.autocompleteDropdown}
                aria-label="Destination suggestions"
              >
                {suggestions.map((item, idx) => {
                  const isActive = idx === activeIndex;
                  const isSelected = selectedDest?.destination?.id === item.id;
                  return (
                    <li key={item.id} role="option" aria-selected={isSelected}>
                      <button
                        type="button"
                        className={`${styles.autocompleteOption} ${isActive ? styles.autocompleteOptionActive : ""
                          } ${isSelected ? styles.autocompleteOptionSelected : ""}`}
                        onMouseDown={(ev) => {
                          ev.preventDefault();
                          applyDestinationSelection(item);
                        }}
                      >
                        <div className={styles.autocompleteOptionMain}>
                          <span className={styles.autocompleteOptionName}>{item.name}</span>
                          <span className={styles.autocompleteOptionMeta}>
                            {item.type ? item.type.charAt(0).toUpperCase() + item.type.slice(1) : "Destination"} •{" "}
                            {item.country}
                          </span>
                        </div>
                        <span
                          className={`${styles.kindBadge} ${item.kind === "domestic" ? styles.kindBadgeDomestic : styles.kindBadgeInternational
                            }`}
                        >
                          {item.kind === "domestic" ? "Domestic" : "International"}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {destError && (
            <div className={styles.destValidationError} role="alert">
              <span aria-hidden="true">⚠️</span>
              <span>{destError}</span>
            </div>
          )}

          {selectedDest && (
            <div className={styles.selectedInfoCard} aria-live="polite">
              <div className={styles.selectedChipRow}>
                <span className={styles.selectedChip}>
                  <span aria-hidden="true">📍</span>
                  <span>{selectedDest.destination.name}</span>
                  <button
                    type="button"
                    className={styles.selectedChipRemove}
                    onClick={clearDestinationSelection}
                    aria-label={`Remove ${selectedDest.destination.name}`}
                  >
                    ✕
                  </button>
                </span>
                <span
                  className={`${styles.kindBadge} ${selectedDest.kind === "domestic"
                    ? styles.kindBadgeDomestic
                    : styles.kindBadgeInternational
                    }`}
                >
                  {selectedDest.kind === "domestic" ? "🇮🇳 Domestic" : "🌍 International"}
                </span>
              </div>

              <div className={styles.classificationMetaGrid}>
                <div className={styles.classificationMetaItem}>
                  <span className={styles.classificationMetaLabel}>Destination</span>
                  <span className={styles.classificationMetaValue}>{selectedDest.destination.name}</span>
                </div>
                <div className={styles.classificationMetaItem}>
                  <span className={styles.classificationMetaLabel}>Travel Type</span>
                  <span className={styles.classificationMetaValue}>
                    {selectedDest.kind === "domestic" ? "Domestic" : "International"}
                  </span>
                </div>
                <div className={styles.classificationMetaItem}>
                  <span className={styles.classificationMetaLabel}>Country</span>
                  <span className={styles.classificationMetaValue}>{selectedDest.country}</span>
                </div>
              </div>
            </div>
          )}

          <div className={styles.destSuggestionsGroup}>
            <span className={styles.destSuggestionsLabel}>Popular Trending Escapes:</span>
            <div className={styles.destPillsList} role="group" aria-label="Suggested destinations">
              {POPULAR_DESTINATIONS.map((d) => {
                const isSelected =
                  selectedDest &&
                  (selectedDest.destination.name.toLowerCase().includes(d.name.toLowerCase()) ||
                    selectedDest.destination.slug.toLowerCase() === d.name.toLowerCase());
                return (
                  <button
                    key={d.name}
                    type="button"
                    className={`${styles.destPill} ${isSelected ? styles.destPillActive : ""}`}
                    onClick={() => applyDestinationSelection(d.name)}
                  >
                    <span aria-hidden="true">{d.icon}</span>
                    <span>{d.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className={styles.navRow}>
            <button
              type="button"
              className={styles.btnSurprise}
              onClick={handleSurpriseMe}
              aria-label="Surprise Me with a Domestic or International destination"
            >
              <span className={styles.surpriseIcon} aria-hidden="true">✨</span>
              <span>Surprise Me</span>
            </button>
            <button
              type="button"
              className={styles.btnPrimary}
              onClick={handleDestinationNext}
            >
              <span>Next Step</span>
              <span>&rarr;</span>
            </button>
          </div>
        </div>
      )}

      {/* ── STEP 1: DOMESTIC OR INTERNATIONAL ───────────────────── */}
      {step === 1 && (
        <div className={styles.questionBox}>
          <h3 className={styles.questionTitle}>
            <span className={styles.questionIcon} aria-hidden="true">✈️</span>
            Domestic or international journey?
          </h3>

          <div className={styles.cardsGrid2} role="group" aria-label="Select trip type">
            <button
              type="button"
              className={`${styles.selectCard} ${a.kind === "domestic" ? styles.selectCardActive : ""}`}
              onClick={() => handleStep2KindSelect("domestic")}
            >
              <div className={styles.cardIconHeader}>
                <span className={styles.cardIconWrap} aria-hidden="true">🇮🇳</span>
                <span className={styles.checkIndicator} aria-hidden="true">✓</span>
              </div>
              <h4 className={styles.cardTitle}>Domestic (India)</h4>
              <p className={styles.cardDesc}>
                Heritage palaces, tranquil backwaters, majestic Himalayas, and golden beaches across Incredible India.
              </p>
            </button>

            <button
              type="button"
              className={`${styles.selectCard} ${a.kind === "international" ? styles.selectCardActive : ""}`}
              onClick={() => handleStep2KindSelect("international")}
            >
              <div className={styles.cardIconHeader}>
                <span className={styles.cardIconWrap} aria-hidden="true">🌍</span>
                <span className={styles.checkIndicator} aria-hidden="true">✓</span>
              </div>
              <h4 className={styles.cardTitle}>International</h4>
              <p className={styles.cardDesc}>
                Exotic tropical atolls, iconic European capitals, Asian marvels, and bespoke worldwide voyages.
              </p>
            </button>
          </div>
        </div>
      )}

      {/* ── STEP 2: WHO IS TRAVELLING ───────────────────────────── */}
      {step === 2 && (
        <div className={styles.questionBox}>
          <div className={styles.questionHeaderRow}>
            <h3 className={styles.questionTitle}>
              <span className={styles.questionIcon} aria-hidden="true">👥</span>
              Who is travelling with you?
            </h3>
            {autoClassified && !isSurpriseMode && a.kind && (
              <span className={styles.autoDetectedBadge}>
                <Check size={13} strokeWidth={2.5} aria-hidden="true" />
                <span>{a.kind === "domestic" ? "Domestic" : "International"} auto-detected</span>
              </span>
            )}
          </div>

          <div className={styles.cardsGrid3} role="group" aria-label="Select traveller companion">
            {TRAVELLER_TYPES.map((t) => {
              const details = TRAVELLER_DETAILS[t.value] || { icon: "🎒", subtitle: "Comfortable travel arrangements" };
              const isSelected = a.traveller_type === t.value;
              return (
                <button
                  key={t.value}
                  type="button"
                  className={`${styles.selectCard} ${isSelected ? styles.selectCardActive : ""}`}
                  onClick={() => pick({ traveller_type: t.value })}
                >
                  <div className={styles.cardIconHeader}>
                    <span className={styles.cardIconWrap} aria-hidden="true">{details.icon}</span>
                    <span className={styles.checkIndicator} aria-hidden="true">✓</span>
                  </div>
                  <h4 className={styles.cardTitle}>{t.label}</h4>
                  <p className={styles.cardDesc}>{details.subtitle}</p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ── STEP 3: BUDGET PER PERSON ───────────────────────────── */}
      {step === 3 && (
        <div className={styles.questionBox}>
          <h3 className={styles.questionTitle}>
            <span className={styles.questionIcon} aria-hidden="true">💎</span>
            What is your approximate budget per person?
          </h3>

          <div className={styles.cardsGrid4} role="group" aria-label="Select budget range">
            {BUDGETS.map((b) => {
              const isSelected = a.budget_per_person === b.v;
              return (
                <button
                  key={b.l}
                  type="button"
                  className={`${styles.selectCard} ${isSelected ? styles.selectCardActive : ""}`}
                  onClick={() =>
                    pick({
                      budget_min: b.min,
                      budget_max: b.max,
                      budget_per_person: b.v,
                    })
                  }
                >
                  <div className={styles.cardIconHeader}>
                    <span className={styles.cardIconWrap} aria-hidden="true">{b.icon}</span>
                    <span className={styles.checkIndicator} aria-hidden="true">✓</span>
                  </div>
                  <h4 className={styles.cardTitle}>{b.l}</h4>
                  <p className={styles.cardDesc}>{b.subtitle}</p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ── STEP 4: DURATION (DAYS) ─────────────────────────────── */}
      {step === 4 && (
        <div className={styles.questionBox}>
          <h3 className={styles.questionTitle}>
            <span className={styles.questionIcon} aria-hidden="true">🗓️</span>
            How many days are you planning?
          </h3>

          <div className={styles.cardsGrid4} role="group" aria-label="Select trip duration">
            {DAYS.map((d) => {
              const isSelected = a.days === d.v;
              return (
                <button
                  key={d.l}
                  type="button"
                  className={`${styles.selectCard} ${isSelected ? styles.selectCardActive : ""}`}
                  onClick={() =>
                    pick({
                      days_min: d.min,
                      days_max: d.max,
                      days: d.v,
                    })
                  }
                >
                  <div className={styles.cardIconHeader}>
                    <span className={styles.cardIconWrap} aria-hidden="true">{d.icon}</span>
                    <span className={styles.checkIndicator} aria-hidden="true">✓</span>
                  </div>
                  <h4 className={styles.cardTitle}>{d.l}</h4>
                  <p className={styles.cardDesc}>{d.subtitle}</p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ── STEP 5: PREFERRED EXPERIENCES (THEMES) ──────────────── */}
      {step === 5 && (
        <div className={styles.questionBox}>
          <h3 className={styles.questionTitle}>
            <span className={styles.questionIcon} aria-hidden="true">✨</span>
            What type of experiences do you prefer?
          </h3>
          <p style={{ color: "var(--muted)", fontSize: "0.9rem", margin: "-10px 0 16px" }}>
            Select one or more vibes that speak to your dream vacation:
          </p>

          <div className={styles.themeGrid} role="group" aria-label="Choose travel themes">
            {THEMES.map((t) => {
              const isSelected = a.experiences.includes(t);
              const info = THEME_DETAILS[t] || { label: t, icon: "🌟" };
              return (
                <button
                  key={t}
                  type="button"
                  className={`${styles.themeChip} ${isSelected ? styles.themeChipActive : ""}`}
                  onClick={() => toggleTheme(t)}
                  aria-pressed={isSelected}
                >
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                    <span aria-hidden="true">{info.icon}</span>
                    <span>{info.label}</span>
                  </span>
                  <span className={styles.themeCheck} aria-hidden="true">✓</span>
                </button>
              );
            })}
          </div>

          <div className={styles.navRow}>
            <span style={{ fontSize: "0.85rem", color: "var(--muted)", fontWeight: 500 }}>
              {a.experiences.length > 0
                ? `${a.experiences.length} experience${a.experiences.length > 1 ? "s" : ""} selected`
                : "Select any themes or proceed directly"}
            </span>
            <Button
              loading={busy}
              onClick={find}
              className={styles.btnPrimary}
            >
              <span>Show My Holidays</span>
              <Sparkles size={16} strokeWidth={2} aria-hidden="true" />
            </Button>
          </div>
        </div>
      )}

      {/* ── STEP 6: RECOMMENDATION RESULTS ──────────────────────── */}
      {step === STEPS && results && (() => {
        const exactMatches = Array.isArray(results) ? results : (results.exact_matches || []);
        const closeMatches = Array.isArray(results) ? [] : (results.close_matches || []);
        const destLabel = a.destination || results.destination || "";
        const cleanDestLabel = destLabel.replace(/\s*\([^)]*\)\s*/g, "").trim();
        const hasAny = exactMatches.length > 0 || closeMatches.length > 0;
        const plannerSummary = getPlannerSummary();
        const browseKind = a.kind === "domestic" ? "domestic" : a.kind === "international" ? "international" : null;
        const browseLabel = browseKind === "domestic" ? "Domestic" : browseKind === "international" ? "International" : "All";
        const browseUrl = browseKind ? `/packages?category=${browseKind}` : "/packages";

        const budgetLabel = BUDGETS.find((b) => b.v === a.budget_per_person)?.l;
        const daysLabel = DAYS.find((d) => d.v === a.days)?.l;
        const travLabel = TRAVELLER_TYPES.find((t) => t.value === a.traveller_type)?.label || a.traveller_type;

        const activeChips = [
          a.destination ? { key: "destination", label: a.destination } : null,
          !a.destination && a.kind
            ? { key: "kind", label: a.kind === "domestic" ? "Domestic (India)" : "International" }
            : null,
          a.traveller_type ? { key: "traveller_type", label: travLabel } : null,
          budgetLabel ? { key: "budget", label: budgetLabel } : null,
          daysLabel ? { key: "days", label: daysLabel } : null,
          ...(a.experiences || []).map((exp) => ({
            key: "experience",
            value: exp,
            label: THEME_DETAILS[exp]?.label || exp,
          })),
        ].filter(Boolean);

        const scrollToCustomForm = () => {
          if (leadBoxRef.current) {
            leadBoxRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
          }
          setTimeout(() => leadNameInputRef.current?.focus(), 300);
        };

        return (
          <div className={styles.questionBox}>
            {/* Selected Preferences Chip Bar */}
            <div className={styles.prefChipBar}>
              <div className={styles.prefChipsList} role="group" aria-label="Selected holiday preferences">
                {activeChips.map((chip) => (
                  <button
                    key={`${chip.key}-${chip.value || chip.label}`}
                    type="button"
                    disabled={busy}
                    className={styles.prefChip}
                    onClick={() => handleRemoveChip(chip.key, chip.value)}
                    aria-label={`Remove ${chip.label} filter`}
                    title={`Remove ${chip.label}`}
                  >
                    <span>{chip.label}</span>
                    <span className={styles.prefChipRemove} aria-hidden="true">
                      <X size={12} strokeWidth={2.4} />
                    </span>
                  </button>
                ))}
              </div>
              <div className={styles.prefBarActions}>
                <button
                  type="button"
                  className={styles.prefBarBtn}
                  onClick={() => setStep(0)}
                >
                  <SlidersHorizontal size={14} strokeWidth={2} aria-hidden="true" />
                  <span>Edit All</span>
                </button>
                <button
                  type="button"
                  className={styles.prefBarBtn}
                  onClick={reset}
                >
                  <RotateCcw size={14} strokeWidth={2} aria-hidden="true" />
                  <span>Start Over</span>
                </button>
              </div>
            </div>

            <div className={styles.resultsHeader}>
              <div className={styles.resultsBadge}>
                <Sparkles size={13} strokeWidth={2.2} aria-hidden="true" />
                <span>
                  {isSurpriseMode
                    ? "Curated Surprise Selection"
                    : exactMatches.length > 0
                      ? "Exact Matches for Your Travel Style"
                      : closeMatches.length > 0
                        ? `Close Matches in ${destLabel || "Your Selection"}`
                        : "Bespoke Concierge Planning"}
                </span>
              </div>
              <h3 className={styles.questionTitle}>
                {exactMatches.length > 0
                  ? `Exact Matches for You (${exactMatches.length})`
                  : closeMatches.length > 0
                    ? `No Exact Matches — Closest Options in ${destLabel || "Your Destination"} (${closeMatches.length})`
                    : cleanDestLabel
                      ? `No matching packages in ${cleanDestLabel} yet`
                      : "No matching packages found yet"}
              </h3>
            </div>

            {exactMatches.length > 0 && (
              <div
                className={`${styles.resultsGrid} ${
                  exactMatches.length === 1
                    ? styles.resultsGridSingle
                    : exactMatches.length === 2
                      ? styles.resultsGridDouble
                      : ""
                }`}
              >
                {exactMatches.map((r) => (
                  <PackageCard key={r.package_id} pkg={r} reasons={r.reasons} />
                ))}
              </div>
            )}

            {closeMatches.length > 0 && (
              <div className={styles.closeMatchesSection}>
                {exactMatches.length > 0 && (
                  <h4 className={styles.closeMatchesHeading}>
                    Close Matches in {destLabel || "Same Destination"} ({closeMatches.length})
                  </h4>
                )}
                <div
                  className={`${styles.resultsGrid} ${
                    closeMatches.length === 1
                      ? styles.resultsGridSingle
                      : closeMatches.length === 2
                        ? styles.resultsGridDouble
                        : ""
                  }`}
                >
                  {closeMatches.map((r) => (
                    <PackageCard
                      key={r.package_id}
                      pkg={r}
                      reasons={r.reasons}
                      mismatchNotes={r.mismatch_notes}
                    />
                  ))}
                </div>
              </div>
            )}

            {!hasAny && (
              <div className={styles.emptyStateBox} role="status">
                <div className={styles.emptyIconRing} aria-hidden="true">
                  <div className={styles.emptyIconBadge}>
                    <Compass size={26} strokeWidth={1.9} />
                  </div>
                </div>
                <h4 className={styles.emptyStateHeading}>
                  {cleanDestLabel
                    ? `No matching packages in ${cleanDestLabel} yet`
                    : "No matching packages for these filters yet"}
                </h4>
                <p className={styles.emptyStateDesc}>
                  Our travel designers can tailor a custom {cleanDestLabel || "holiday"} itinerary around your group, budget, and dates in under 24 hours.
                </p>
                <div className={styles.emptyStateActions}>
                  <button
                    type="button"
                    className={styles.emptyPrimaryBtn}
                    onClick={scrollToCustomForm}
                  >
                    <Sparkles size={16} strokeWidth={2} aria-hidden="true" />
                    <span>Request Custom {cleanDestLabel || "Holiday"} Itinerary</span>
                    <ArrowRight size={16} strokeWidth={2.2} aria-hidden="true" />
                  </button>
                  <Link
                    to={browseUrl}
                    className={styles.btnSecondaryPill}
                    style={{ textDecoration: "none" }}
                  >
                    <span>Browse All {browseLabel} Packages</span>
                    <ArrowRight size={15} strokeWidth={2.1} aria-hidden="true" />
                  </Link>
                </div>
              </div>
            )}

            {/* WhatsApp Direct Concierge Box */}
            <div className={styles.leadBox} ref={leadBoxRef}>
              <h4 className={styles.leadTitle}>
                <span className={styles.leadTitleIcon} aria-hidden="true">
                  <MessageCircle size={18} strokeWidth={2.1} />
                </span>
                <span>Receive Itineraries &amp; Transparent Quotes on WhatsApp</span>
              </h4>
              <p className={styles.leadSub}>
                Your planner preferences below will be shared automatically with our travel concierge for tailored itineraries and transparent quotes.
              </p>

              <div className={styles.leadPrefillSummary} aria-label="Attached planner summary">
                <span className={styles.leadMiniBadge}>
                  <span className={styles.leadMiniLabel}>Destination</span>
                  <strong>{plannerSummary.destination}</strong>
                </span>
                <span className={styles.leadMiniBadge}>
                  <span className={styles.leadMiniLabel}>Companion</span>
                  <strong>{plannerSummary.companion}</strong>
                </span>
                <span className={styles.leadMiniBadge}>
                  <span className={styles.leadMiniLabel}>Budget</span>
                  <strong>{plannerSummary.budget}</strong>
                </span>
                <span className={styles.leadMiniBadge}>
                  <span className={styles.leadMiniLabel}>Duration</span>
                  <strong>{plannerSummary.duration}</strong>
                </span>
                {plannerSummary.experiences.length > 0 && (
                  <span className={styles.leadMiniBadge}>
                    <span className={styles.leadMiniLabel}>Vibes</span>
                    <strong>{plannerSummary.experiences.join(", ")}</strong>
                  </span>
                )}
              </div>

              {leadError && (
                <div className={styles.destValidationError} role="alert" style={{ marginBottom: 12 }}>
                  <span>{leadError}</span>
                </div>
              )}

              {sent ? (
                <div className={styles.successAlert}>
                  <Check size={18} strokeWidth={2.4} aria-hidden="true" />
                  <span>
                    Thank you! Our travel concierge received your {plannerSummary.destination} preferences ({plannerSummary.companion}, {plannerSummary.budget}, {plannerSummary.duration}) and will WhatsApp your custom options shortly.
                  </span>
                </div>
              ) : (
                <form onSubmit={sendLead} className={styles.leadForm} noValidate>
                  <div className={styles.leadInputWrap}>
                    <User size={16} strokeWidth={2} className={styles.leadInputIcon} aria-hidden="true" />
                    <input
                      ref={leadNameInputRef}
                      required
                      className={styles.leadInput}
                      placeholder="Your Full Name"
                      value={lead.name}
                      onChange={(e) => {
                        setLeadError("");
                        setLead({ ...lead, name: e.target.value });
                      }}
                      aria-label="Your Name"
                    />
                  </div>
                  <div className={styles.leadInputWrap}>
                    <Phone size={16} strokeWidth={2} className={styles.leadInputIcon} aria-hidden="true" />
                    <input
                      required
                      type="tel"
                      className={styles.leadInput}
                      placeholder="WhatsApp Mobile Number"
                      value={lead.mobile}
                      onChange={(e) => {
                        setLeadError("");
                        setLead({ ...lead, mobile: e.target.value });
                      }}
                      aria-label="Mobile Number"
                    />
                  </div>
                  <button type="submit" disabled={leadBusy} className={styles.btnWhatsapp}>
                    <MessageCircle size={17} strokeWidth={2.1} aria-hidden="true" />
                    <span>{leadBusy ? "Sending..." : "Send on WhatsApp"}</span>
                    <ArrowRight size={16} strokeWidth={2.2} aria-hidden="true" />
                  </button>
                </form>
              )}
            </div>
          </div>
        );
      })()}

      {/* ── Back / Previous Step Button ───────────────────────── */}
      {step > 0 && step < STEPS && (
        <div style={{ marginTop: 14 }}>
          <button
            type="button"
            className={styles.btnGhost}
            onClick={() => setStep(step === 2 && autoClassified && !isSurpriseMode ? 0 : step - 1)}
            aria-label="Previous question"
          >
            <span>&larr;</span>
            <span>Previous</span>
          </button>
        </div>
      )}
    </div>
  );
}
