import { useState, useEffect, useMemo, useCallback } from "react";
import { useSearchParams, useNavigate, Link } from "react-router-dom";
import { getPublicDepartures, getDeparturesFacets, getGroupToursConfig } from "../../services/departure.service";
import { groupToursTranslations } from "../../locales/groupTours";
import { useLanguage } from "../../context/LanguageContext";
import useAuth from "../../hooks/useAuth";
import { WHATSAPP_NUMBER } from "../../config/api";
import { whatsappLink } from "../../utils/helper";
import DepartureFilterBar from "./DepartureFilterBar";
import DepartureCard from "./DepartureCard";
import DepartureCalendar from "./DepartureCalendar";
import DepartureList from "./DepartureList";
import WaitlistModal from "./WaitlistModal";
import NotifyModal from "./NotifyModal";
import GroupRequestModal from "./GroupRequestModal";
import RequestAnotherDateModal from "./RequestAnotherDateModal";
import DepartureDetailModal from "./DepartureDetailModal";
import ReservationModal from "../../components/reservation/ReservationModal";
import styles from "./GroupTours.module.css";

const DEPARTURE_CATEGORIES = [
  { id: "", label: "All Departures", icon: "✨" },
  { id: "spiritual", label: "Spiritual", icon: "🕉️" },
  { id: "domestic", label: "Domestic Adventure", icon: "🇮🇳" },
  { id: "friends", label: "Friends Holiday", icon: "🎒" },
  { id: "couple", label: "Couple & Honeymoon", icon: "💑" },
  { id: "family", label: "Family Holiday", icon: "👨‍👩‍👧‍👦" },
  { id: "international", label: "International", icon: "✈️" },
  { id: "luxury-wellness", label: "Luxury Wellness & Spa", icon: "🌸" },
];

export default function GroupTours() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { t } = useLanguage();
  const lang = "en";
  const { isStaff } = useAuth();

  // Modals state
  const [selectedDepartureForWaitlist, setSelectedDepartureForWaitlist] = useState(null);
  const [selectedDepartureDetailId, setSelectedDepartureDetailId] = useState(null);
  const [reservationDep, setReservationDep] = useState(null);
  const [notifyModalOpen, setNotifyModalOpen] = useState(false);
  const [groupRequestModalOpen, setGroupRequestModalOpen] = useState(false);
  const [requestDateDep, setRequestDateDep] = useState(null);

  // Dynamic config, Facets & Departures state
  const [config, setConfig] = useState(null);
  const [facets, setFacets] = useState(null);
  const [departuresData, setDeparturesData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Check if preview mode is requested by staff
  const isPreviewMode = isStaff && searchParams.get("preview") === "1";

  // Parse active filters from URL search params
  const filters = useMemo(() => {
    return {
      q: searchParams.get("q") || "",
      category: searchParams.get("category") || "",
      month: searchParams.get("month") || "",
      departure_city: searchParams.get("city") || searchParams.get("departure_city") || "",
      destination: searchParams.get("destination") || "",
      max_price: searchParams.get("max_price") || "",
      days: searchParams.get("days") || "",
      tags: searchParams.get("tags") || "",
      leader_language: searchParams.get("leader_language") || "",
      guaranteed_only: searchParams.get("guaranteed_only") || "",
      available_only: searchParams.get("available_only") || "",
      sort: searchParams.get("sort") || "date",
      view: searchParams.get("view") || "cards",
      page: Number(searchParams.get("page")) || 1,
    };
  }, [searchParams]);

  // Search input local state for smooth typing
  const [searchInput, setSearchInput] = useState(filters.q);

  useEffect(() => {
    setSearchInput(filters.q);
  }, [filters.q]);

  // SEO & Structured Data (JSON-LD) for Group Tours
  useEffect(() => {
    const seoTitle =
      config?.seo?.title?.[lang] ||
      config?.seo?.title?.en ||
      "Fixed Date Group Tours & Guaranteed Departures | Roamy Vibes";
    const seoDesc =
      config?.seo?.description?.[lang] ||
      config?.seo?.description?.en ||
      "Explore guaranteed fixed departures, small group tours with expert tour leaders, and seamless seat reservations across India and international destinations.";

    document.title = seoTitle;
    let metaDesc = document.querySelector('meta[name="description"]');
    if (!metaDesc) {
      metaDesc = document.createElement("meta");
      metaDesc.name = "description";
      document.head.appendChild(metaDesc);
    }
    metaDesc.content = seoDesc;

    let ogTitle = document.querySelector('meta[property="og:title"]');
    if (!ogTitle) {
      ogTitle = document.createElement("meta");
      ogTitle.setAttribute("property", "og:title");
      document.head.appendChild(ogTitle);
    }
    ogTitle.content = seoTitle;

    const script = document.createElement("script");
    script.type = "application/ld+json";
    script.id = "group-tours-jsonld";
    script.innerHTML = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "ItemList",
      "name": "Roamy Vibes Group Tours & Fixed Departures",
      "description": "Fixed date departures with guaranteed small groups and dedicated tour leaders.",
      "itemListElement": (departuresData?.items || []).slice(0, 10).map((dep, idx) => ({
        "@type": "Event",
        "position": idx + 1,
        "name": dep.package?.title || "Group Tour",
        "startDate": dep.start_date,
        "endDate": dep.end_date || dep.start_date,
        "location": {
          "@type": "Place",
          "name": dep.departure_city,
        },
        "offers": {
          "@type": "Offer",
          "price": dep.price_from,
          "priceCurrency": "INR",
          "availability": dep.seats_left > 0 ? "https://schema.org/InStock" : "https://schema.org/SoldOut",
        },
      })),
    });
    const existing = document.getElementById("group-tours-jsonld");
    if (existing) existing.remove();
    document.head.appendChild(script);

    return () => {
      const el = document.getElementById("group-tours-jsonld");
      if (el) el.remove();
    };
  }, [departuresData]);

  // Update URL helper (preserves Back/Forward and makes URLs shareable)
  const updateQuery = useCallback(
    (updates, resetPage = true) => {
      const next = new URLSearchParams(searchParams);
      for (const [k, v] of Object.entries(updates)) {
        if (v !== undefined && v !== null && v !== "") {
          next.set(k, String(v));
        } else {
          next.delete(k);
        }
      }
      if (resetPage && !updates.page) {
        next.set("page", "1");
      }
      setSearchParams(next, { replace: false });
    },
    [searchParams, setSearchParams]
  );

  const handleFilterChange = (key, value) => {
    updateQuery({ [key]: value });
  };

  const handleRemoveFilter = (filterKey) => {
    if (filterKey.startsWith("tag:")) {
      const tagToRemove = filterKey.replace("tag:", "");
      const curr = (filters.tags || "").split(",").filter((x) => x && x !== tagToRemove);
      updateQuery({ tags: curr.join(",") });
    } else {
      updateQuery({ [filterKey]: "" });
    }
  };

  const handleClearFilters = () => {
    const keepView = filters.view !== "cards" ? { view: filters.view } : {};
    setSearchParams(new URLSearchParams(keepView));
  };

  // Fetch Config and Facets once on mount or when preview mode changes
  useEffect(() => {
    getGroupToursConfig(isPreviewMode)
      .then((cfg) => setConfig(cfg))
      .catch((err) => console.error("Error loading group tours config:", err));

    getDeparturesFacets()
      .then((data) => setFacets(data))
      .catch((err) => console.error("Error loading facets:", err));
  }, [isPreviewMode]);

  // Fetch Departures when filters change
  const fetchDepartures = useCallback(() => {
    setLoading(true);
    setError(null);

    const query = {
      category: filters.category || undefined,
      month: filters.month || undefined,
      departure_city: filters.departure_city || undefined,
      destination: filters.destination || undefined,
      max_price: filters.max_price ? Number(filters.max_price) : undefined,
      days: filters.days ? Number(filters.days) : undefined,
      tags: filters.tags ? filters.tags.split(",").filter(Boolean) : undefined,
      leader_language: filters.leader_language || undefined,
      guaranteed_only: filters.guaranteed_only === "true",
      available_only: filters.available_only === "true",
      sort: filters.sort || "date",
      page: filters.q ? 1 : filters.page || 1,
      page_size: filters.q ? 50 : 12,
      lang: lang || "en",
      preview: isPreviewMode ? "true" : undefined,
    };

    getPublicDepartures(query)
      .then((res) => {
        let items = res.items || [];
        // Local keyword search matching title, destination, city or tags if provided
        if (filters.q) {
          const qLower = filters.q.toLowerCase().trim();
          items = items.filter(
            (d) =>
              d.package?.title?.toLowerCase().includes(qLower) ||
              d.package?.destination?.toLowerCase().includes(qLower) ||
              d.departure_city?.toLowerCase().includes(qLower) ||
              (d.tags || []).some((t) => t.toLowerCase().includes(qLower))
          );
        }
        setDeparturesData({
          ...res,
          items,
          total: filters.q ? items.length : res.total,
        });
      })
      .catch((err) => {
        console.error("Failed to load departures:", err);
        setError(err?.response?.data?.error?.message || err?.message || "Failed to load group departures");
      })
      .finally(() => {
        setLoading(false);
      });
  }, [filters, lang, isPreviewMode]);

  useEffect(() => {
    fetchDepartures();
  }, [fetchDepartures]);

  // Freshness: refetch when the tab regains focus and every 60 seconds
  useEffect(() => {
    const handleFocus = () => {
      fetchDepartures();
    };
    window.addEventListener("focus", handleFocus);
    const interval = setInterval(() => {
      fetchDepartures();
    }, 60000);

    return () => {
      window.removeEventListener("focus", handleFocus);
      clearInterval(interval);
    };
  }, [fetchDepartures]);

  // Actions on departures
  const handleViewDetails = (dep) => {
    setSelectedDepartureDetailId(dep.id);
  };

  const handleReserve = (dep) => {
    if (!dep) return;
    if (dep.status === "SOLD_OUT" || (dep.seats_left ?? 0) <= 0 || dep.sales_closed) {
      setSelectedDepartureForWaitlist(dep);
      return;
    }
    setReservationDep(dep);
  };

  const handleWaitlist = (dep) => {
    setSelectedDepartureForWaitlist(dep);
  };

  // Automatically open reservation modal if departure is in URL query (e.g. priority link from waitlist)
  useEffect(() => {
    const depParam = searchParams.get("departure");
    if (depParam && departuresData?.items?.length) {
      const match = departuresData.items.find((d) => String(d.id) === String(depParam));
      if (match) {
        if (match.status === "SOLD_OUT" || (match.seats_left ?? 0) <= 0 || match.sales_closed) {
          setSelectedDepartureForWaitlist(match);
        } else {
          setReservationDep(match);
        }
      }
    }
  }, [searchParams, departuresData]);

  const handleEnquire = (dep) => {
    setRequestDateDep(dep);
  };

  // WhatsApp Link for Bottom CTA
  const generalWhatsappHref = whatsappLink(
    WHATSAPP_NUMBER || "919876543210",
    "Hi Roamy Vibes, I would like to request a custom group departure for my dates."
  );

  // Check if system has departures vs filter empty state
  const isFilterApplied = Boolean(
    filters.q ||
      filters.category ||
      filters.month ||
      filters.departure_city ||
      filters.destination ||
      filters.max_price ||
      filters.days ||
      filters.tags ||
      filters.leader_language ||
      filters.guaranteed_only === "true" ||
      filters.available_only === "true"
  );

  const totalDepartures = departuresData?.total ?? 0;
  const items = departuresData?.items || [];

  // Dynamic Content from admin page settings (localized with locale fallback)
  const dynamicHeroTitle = config?.content?.hero_title?.[lang] || config?.content?.hero_title?.en || t.heroTitle;
  const dynamicHeroSubtext = config?.content?.hero_subtext?.[lang] || config?.content?.hero_subtext?.en || t.heroSubtext;
  const dynamicSearchPlaceholder = config?.content?.search_placeholder?.[lang] || config?.content?.search_placeholder?.en || t.searchPlaceholder;
  const heroBgImage = config?.content?.hero_image;

  const activeCitiesCount = facets?.departure_cities?.length || 0;
  const activeMonthsCount = facets?.months?.length || 0;

  return (
    <div className={styles.pageWrapper}>
      <div className={styles.container}>
        {/* 1. LUXURY HERO SECTION */}
        <section
          className={styles.hero}
          style={
            heroBgImage
              ? {
                  backgroundImage: `linear-gradient(135deg, rgba(11, 48, 73, 0.90) 0%, rgba(14, 158, 173, 0.74) 100%), url(${heroBgImage})`,
                }
              : undefined
          }
          aria-label="Group Tours Header"
        >
          <div className={styles.heroGlowLeft} aria-hidden="true" />
          <div className={styles.heroGlowRight} aria-hidden="true" />
          <div className={styles.heroPattern} aria-hidden="true" />

          <div className={styles.heroTopBar}>
            <div className={styles.heroEyebrow}>
              <span aria-hidden="true">✦</span>
              <span>Fixed-Date Group Expeditions</span>
            </div>
          </div>

          <div className={styles.heroContent}>
            <h1 className={styles.heroTitle}>{dynamicHeroTitle}</h1>
            <p className={styles.heroSubtext}>{dynamicHeroSubtext}</p>

            <div className={styles.heroBar}>
              {/* Search Box */}
              <form
                className={styles.searchBox}
                onSubmit={(e) => {
                  e.preventDefault();
                  updateQuery({ q: searchInput });
                }}
              >
                <svg className={styles.searchIcon} width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                <input
                  type="text"
                  className={styles.searchInput}
                  placeholder={dynamicSearchPlaceholder}
                  aria-label="Search group tours"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  onBlur={() => {
                    if (searchInput !== filters.q) updateQuery({ q: searchInput });
                  }}
                />
                {searchInput && (
                  <button
                    type="button"
                    className={styles.clearSearchBtn}
                    aria-label="Clear group tour search"
                    onClick={() => {
                      setSearchInput("");
                      if (filters.q) updateQuery({ q: "" });
                    }}
                  >
                    ✕
                  </button>
                )}
              </form>

              <button
                type="button"
                className={styles.heroExploreBtn}
                onClick={() => {
                  const el = document.getElementById("departures-catalog");
                  if (el) el.scrollIntoView({ behavior: "smooth" });
                }}
              >
                <span>Explore Departures</span>
                <span aria-hidden="true">↓</span>
              </button>
            </div>
          </div>

          {(totalDepartures > 0 || activeCitiesCount > 0 || activeMonthsCount > 0) && (
            <div className={styles.heroStatsRow}>
              <div className={styles.heroStatItem}>
                <span className={styles.heroStatValue}>{totalDepartures}</span>
                <span>Live Group Departures</span>
              </div>
              {activeCitiesCount > 0 && (
                <div className={styles.heroStatItem}>
                  <span className={styles.heroStatValue}>{activeCitiesCount}</span>
                  <span>Departure Cities</span>
                </div>
              )}
              {activeMonthsCount > 0 && (
                <div className={styles.heroStatItem}>
                  <span className={styles.heroStatValue}>{activeMonthsCount}</span>
                  <span>Scheduled Travel Months</span>
                </div>
              )}
              <div className={styles.heroStatItem}>
                <span className={styles.heroStatValue}>✓</span>
                <span>Verified Tour Leaders</span>
              </div>
            </div>
          )}
        </section>

        {/* Staff Preview Banner */}
        {isPreviewMode && (
          <div style={{ background: "#fef3c7", border: "1px solid #f59e0b", color: "#92400e", padding: "10px 16px", borderRadius: 12, marginBottom: 20, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <span>
              ⚠️ <strong>Staff Preview Mode Active (?preview=1)</strong>: Showing hidden and inactive group departures.
            </span>
            <button
              type="button"
              className="btn ghost sm"
              style={{ color: "#92400e", fontWeight: 700 }}
              onClick={() => updateQuery({ preview: "" }, false)}
            >
              Exit Preview
            </button>
          </div>
        )}

        {/* 1B. CATEGORY PILLS BAR */}
        <div id="departures-catalog" className={styles.categoryBarContainer} aria-label="Group Tour Categories">
          <div className={styles.categoryScrollWrap}>
            {DEPARTURE_CATEGORIES.map((cat) => {
              const isActive = filters.category === cat.id;
              return (
                <button
                  key={cat.id || "all"}
                  type="button"
                  className={`${styles.categoryPill} ${isActive ? styles.categoryPillActive : ""}`}
                  aria-pressed={isActive}
                  onClick={() => handleFilterChange("category", cat.id)}
                >
                  <span aria-hidden="true">{cat.icon}</span>
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. FILTERS BAR */}
        <DepartureFilterBar
          filters={filters}
          facets={facets}
          config={config}
          lang={lang}
          t={t}
          onFilterChange={handleFilterChange}
          onClearFilters={handleClearFilters}
          onRemoveFilter={handleRemoveFilter}
        />

        {/* 3. CONTROLS BAR: RESULTS COUNT, VIEW TOGGLE, SORT */}
        <div className={styles.controlsBar}>
          <div className={styles.controlsLeft}>
            <span className={styles.resultsCountText}>
              <span className={styles.resultsNumber}>{totalDepartures}</span>{" "}
              {t.resultsCount.replace("{count}", "").trim()}
            </span>
          </div>

          <div className={styles.controlsRight}>
            {/* View Switcher: [Cards] [Calendar] [List] */}
            <div className={styles.viewToggle} role="group" aria-label="Display mode">
              <button
                type="button"
                className={`${styles.viewBtn} ${filters.view === "cards" ? styles.viewBtnActive : ""}`}
                onClick={() => updateQuery({ view: "cards" }, false)}
                aria-pressed={filters.view === "cards"}
              >
                <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                </svg>
                {t.viewToggle.cards}
              </button>
              <button
                type="button"
                className={`${styles.viewBtn} ${filters.view === "calendar" ? styles.viewBtnActive : ""}`}
                onClick={() => updateQuery({ view: "calendar" }, false)}
                aria-pressed={filters.view === "calendar"}
              >
                <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                {t.viewToggle.calendar}
              </button>
              <button
                type="button"
                className={`${styles.viewBtn} ${filters.view === "list" ? styles.viewBtnActive : ""}`}
                onClick={() => updateQuery({ view: "list" }, false)}
                aria-pressed={filters.view === "list"}
              >
                <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
                </svg>
                {t.viewToggle.list}
              </button>
            </div>

            {/* Sort Dropdown */}
            <div className={styles.sortSelectWrap}>
              <label htmlFor="gt-sort-select" className={styles.sortLabel}>
                {t.sortBy}:
              </label>
              <select
                id="gt-sort-select"
                className={styles.sortSelect}
                value={filters.sort}
                onChange={(e) => updateQuery({ sort: e.target.value })}
              >
                <option value="date">{t.sortOptions.date}</option>
                <option value="price_asc">{t.sortOptions.price_asc}</option>
                <option value="price_desc">{t.sortOptions.price_desc}</option>
                <option value="seats_left">{t.sortOptions.seats_left}</option>
                <option value="popularity">{t.sortOptions.popularity}</option>
              </select>
            </div>
          </div>
        </div>

      {/* 4. RESULTS SECTION */}
      {loading ? (
        <div className={styles.cardsGrid}>
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className={styles.skeletonCard} />
          ))}
        </div>
      ) : error ? (
        <div style={{ textAlign: "center", padding: "48px 16px", background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 12 }}>
          <p style={{ color: "#ef4444", fontSize: "1.1rem", marginBottom: 16 }}>{error}</p>
          <button type="button" className={styles.btnPrimary} onClick={fetchDepartures}>
            Retry
          </button>
        </div>
      ) : items.length > 0 ? (
        <>
          {/* Cards View */}
          {filters.view === "cards" && (
            <div className={styles.cardsGrid}>
              {items.map((dep) => (
                <DepartureCard
                  key={dep.id}
                  departure={dep}
                  t={t}
                  config={config}
                  onViewDetails={handleViewDetails}
                  onReserve={handleReserve}
                  onWaitlist={handleWaitlist}
                  onEnquire={handleEnquire}
                />
              ))}
            </div>
          )}

          {/* Calendar View */}
          {filters.view === "calendar" && (
            <DepartureCalendar
              t={t}
              allDepartures={items}
              initialMonth={filters.month}
              onViewDetails={handleViewDetails}
              onReserve={handleReserve}
              onWaitlist={handleWaitlist}
            />
          )}

          {/* List View */}
          {filters.view === "list" && (
            <DepartureList
              departures={items}
              t={t}
              onViewDetails={handleViewDetails}
              onReserve={handleReserve}
              onWaitlist={handleWaitlist}
              onEnquire={handleEnquire}
            />
          )}

            {/* Pagination */}
            {!filters.q && departuresData.total_pages > 1 && (
              <nav className={styles.paginationContainer} aria-label="Pagination">
                <button
                  type="button"
                  className={styles.pageBtn}
                  disabled={filters.page <= 1}
                  onClick={() => {
                    updateQuery({ page: filters.page - 1 }, false);
                    window.scrollTo({ top: 360, behavior: "smooth" });
                  }}
                >
                  ← Previous
                </button>
                {Array.from({ length: departuresData.total_pages }, (_, idx) => idx + 1).map((pageNum) => (
                  <button
                    key={pageNum}
                    type="button"
                    className={`${styles.pageBtn} ${pageNum === filters.page ? styles.pageBtnActive : ""}`}
                    aria-current={pageNum === filters.page ? "page" : undefined}
                    onClick={() => {
                      updateQuery({ page: pageNum }, false);
                      window.scrollTo({ top: 360, behavior: "smooth" });
                    }}
                  >
                    {pageNum}
                  </button>
                ))}
                <button
                  type="button"
                  className={styles.pageBtn}
                  disabled={filters.page >= departuresData.total_pages}
                  onClick={() => {
                    updateQuery({ page: filters.page + 1 }, false);
                    window.scrollTo({ top: 360, behavior: "smooth" });
                  }}
                >
                  Next →
                </button>
              </nav>
            )}
          </>
        ) : (
          /* 5. EMPTY STATES */
          <div className={styles.emptyStateBox}>
            {isFilterApplied ? (
              <div>
                <div style={{ fontSize: "3rem", marginBottom: 12 }}>🔍</div>
                <h3 style={{ fontSize: "1.35rem", fontWeight: 700, color: "var(--text)", marginBottom: 8 }}>
                  {t.emptyStateFiltered.title}
                </h3>
                <p style={{ fontSize: "0.95rem", color: "var(--muted)", maxWidth: 500, margin: "0 auto 24px" }}>
                  {t.emptyStateFiltered.desc}
                </p>
                <div style={{ display: "flex", justifyContent: "center", gap: 12, flexWrap: "wrap" }}>
                  <button type="button" className={styles.btnOutline} onClick={handleClearFilters}>
                    {t.emptyStateFiltered.clearBtn}
                  </button>
                  <button
                    type="button"
                    className={styles.btnPrimary}
                    onClick={() => setNotifyModalOpen(true)}
                  >
                    {t.emptyStateFiltered.notifyBtn}
                  </button>
                  <button
                    type="button"
                    className={styles.btnOutline}
                    onClick={() => setGroupRequestModalOpen(true)}
                  >
                    {t.emptyStateFiltered.groupBtn}
                  </button>
                </div>
              </div>
            ) : (
              <div>
                <div style={{ fontSize: "3rem", marginBottom: 12 }}>🗓️</div>
                <h3 style={{ fontSize: "1.35rem", fontWeight: 700, color: "var(--text)", marginBottom: 8 }}>
                  {t.emptyStateAll.title}
                </h3>
                <p style={{ fontSize: "0.95rem", color: "var(--muted)", maxWidth: 500, margin: "0 auto 24px" }}>
                  {t.emptyStateAll.desc}
                </p>
                <div style={{ display: "flex", justifyContent: "center", gap: 12, flexWrap: "wrap" }}>
                  <button
                    type="button"
                    className={styles.btnPrimary}
                    onClick={() => setNotifyModalOpen(true)}
                  >
                    {t.emptyStateAll.notifyBtn}
                  </button>
                  <Link to="/packages" className={styles.btnOutline} style={{ textDecoration: "none" }}>
                    {t.emptyStateAll.browseBtn}
                  </Link>
                </div>
              </div>
            )}
          </div>
        )}

        {/* 6. GROUP TOUR HIGHLIGHTS SECTION */}
        <section className={styles.highlightsSection} aria-labelledby="gt-highlights-heading">
          <div className={styles.highlightsHeader}>
            <span className={styles.highlightsEyebrow}>The Roamy Vibes Standard</span>
            <h2 id="gt-highlights-heading" className={styles.highlightsHeading}>
              Why Travel With Roamy Vibes Group Tours
            </h2>
          </div>
          <div className={styles.highlightsGrid}>
            <div className={styles.highlightCard}>
              <div className={styles.highlightIcon} aria-hidden="true">🧭</div>
              <h3 className={styles.highlightTitle}>Verified Tour Leaders</h3>
              <p className={styles.highlightDesc}>
                Experienced multilingual tour directors guiding every group departure from start to finish.
              </p>
            </div>
            <div className={styles.highlightCard}>
              <div className={styles.highlightIcon} aria-hidden="true">🗓️</div>
              <h3 className={styles.highlightTitle}>Fixed Departure Dates</h3>
              <p className={styles.highlightDesc}>
                Lock seats up front with real-time availability tracking, 24-hour seat holds, and early-bird savings.
              </p>
            </div>
            <div className={styles.highlightCard}>
              <div className={styles.highlightIcon} aria-hidden="true">✈️</div>
              <h3 className={styles.highlightTitle}>Multi-City Hubs</h3>
              <p className={styles.highlightDesc}>
                Convenient group departures organized directly from major Indian gateway cities.
              </p>
            </div>
            <div className={styles.highlightCard}>
              <div className={styles.highlightIcon} aria-hidden="true">💎</div>
              <h3 className={styles.highlightTitle}>Transparent Pricing</h3>
              <p className={styles.highlightDesc}>
                Clear per-person pricing, itemized GST & advance deposit schedules, and waitlist priority alerts.
              </p>
            </div>
          </div>
        </section>

        {/* 7. LUXURY BOTTOM CTA BLOCK */}
        <section className={styles.bottomCta}>
          <div className={styles.heroGlowLeft} aria-hidden="true" />
          <div className={styles.heroGlowRight} aria-hidden="true" />
          <div style={{ position: "relative", zIndex: 2 }}>
            <h2 className={styles.ctaTitle}>
              {config?.content?.cant_find_date?.heading?.[lang] || t.bottomCta.title}
            </h2>
            <p className={styles.ctaSub}>
              {config?.content?.cant_find_date?.subtext?.[lang] || t.bottomCta.subtitle}
            </p>
            <div className={styles.ctaButtons}>
              <button
                type="button"
                className={styles.btnPrimary}
                style={{ padding: "12px 26px", fontSize: "0.95rem" }}
                onClick={() => setGroupRequestModalOpen(true)}
              >
                {config?.content?.cant_find_date?.button_label?.[lang] || t.bottomCta.requestBtn}
              </button>
              <a
                href={generalWhatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.ctaWhatsappBtn}
              >
                💬 {t.bottomCta.whatsappBtn}
              </a>
            </div>
          </div>
        </section>

        {/* 8. MODALS */}
        {reservationDep && (
          <ReservationModal
            departure={reservationDep}
            onClose={() => setReservationDep(null)}
            onSuccess={fetchDepartures}
          />
        )}

        {selectedDepartureForWaitlist && (
          <WaitlistModal
            departure={selectedDepartureForWaitlist}
            t={t}
            onClose={() => setSelectedDepartureForWaitlist(null)}
            onSuccess={fetchDepartures}
          />
        )}

        {notifyModalOpen && (
          <NotifyModal
            t={t}
            prefillMonth={filters.month}
            destinations={facets?.destinations || []}
            onClose={() => setNotifyModalOpen(false)}
          />
        )}

        {groupRequestModalOpen && (
          <GroupRequestModal
            t={t}
            prefillDestination={filters.destination}
            onClose={() => setGroupRequestModalOpen(false)}
          />
        )}

        {requestDateDep && (
          <RequestAnotherDateModal
            departure={requestDateDep}
            onClose={() => setRequestDateDep(null)}
          />
        )}

        {selectedDepartureDetailId && (
          <DepartureDetailModal
            departureId={selectedDepartureDetailId}
            t={t}
            onClose={() => setSelectedDepartureDetailId(null)}
            onReserve={handleReserve}
            onWaitlist={handleWaitlist}
            onEnquire={handleEnquire}
          />
        )}
      </div>
    </div>
  );
}
