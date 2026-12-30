import { useState, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import useApi from "../../hooks/useApi";
import { searchPackages } from "../../services/package.service";
import PackageCard from "../../components/common/PackageCard";
import { THEMES } from "../../utils/constants";
import styles from "./Packages.module.css";

// Exactly 8 Original Categories in requested order
const CATEGORIES = [
  { id: "", label: "All", icon: "✨", backendValue: "" },
  { id: "spiritual", label: "Spiritual", icon: "🕉️", backendValue: "spiritual" },
  { id: "domestic", label: "Domestic Adventure", icon: "🇮🇳", backendValue: "domestic", aliases: ["domestic-adventure"] },
  { id: "friends", label: "Friends Holiday", icon: "🎒", backendValue: "friends", aliases: ["friends-holiday"] },
  { id: "couple", label: "Couple & Honeymoon", icon: "💑", backendValue: "couple", aliases: ["couple-honeymoon", "honeymoon"] },
  { id: "family", label: "Family Holiday", icon: "👨‍👩‍👧‍👦", backendValue: "family", aliases: ["family-holiday"] },
  { id: "international", label: "International", icon: "✈️", backendValue: "international" },
  { id: "luxury-wellness", label: "Luxury Wellness & Spa", icon: "🌸", backendValue: "luxury-wellness" },
];

const BUDGET_PRESETS = [
  { label: "Any", value: "" },
  { label: "Under ₹25k", value: "25000" },
  { label: "Under ₹50k", value: "50000" },
  { label: "Under ₹1L", value: "100000" },
];

const DURATION_PRESETS = [
  { label: "Any", value: "" },
  { label: "3 Days", value: "3" },
  { label: "5 Days", value: "5" },
  { label: "7 Days", value: "7" },
  { label: "10 Days", value: "10" },
];

export default function Packages() {
  const [params, setParams] = useSearchParams();
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  const f = Object.fromEntries(params.entries());

  const set = (k, v) => {
    const p = new URLSearchParams(params);
    if (v !== undefined && v !== null && v !== "") {
      p.set(k, v);
    } else {
      p.delete(k);
    }
    if (k !== "page") {
      p.delete("page");
    }
    setParams(p);
  };

  const removeFilter = (k) => {
    const p = new URLSearchParams(params);
    p.delete(k);
    p.delete("page");
    setParams(p);
  };

  const clearAllFilters = () => {
    setParams({});
  };

  // Resolve active category object and backend query value
  const activeCategory = useMemo(() => {
    if (!f.category) return CATEGORIES[0];
    const catParam = f.category.toLowerCase().trim();
    return (
      CATEGORIES.find(
        (c) => c.id === catParam || c.backendValue === catParam || c.aliases?.includes(catParam)
      ) || null
    );
  }, [f.category]);

  const queryCategory = activeCategory?.backendValue || (f.category || undefined);

  const query = {
    ...f,
    category: queryCategory || undefined,
    max_price: f.max_budget ? Number(f.max_budget) * 100 : undefined,
    has_departures: f.has_departures === "true" ? true : undefined,
    page: f.page ? Number(f.page) : 1,
    page_size: 24,
  };
  delete query.max_budget;
  if (query.destination_id && !query.destination) {
    delete query.destination_id;
  }

  const { data, loading, error, run } = useApi(
    () => searchPackages(query),
    [params.toString()]
  );

  const destinationSlug = f.destination;
  const formattedDestinationName = destinationSlug
    ? destinationSlug
        .split("-")
        .map((w) => w[0].toUpperCase() + w.slice(1))
        .join(" ")
    : null;

  // Active filters count calculation (excluding default sort & page)
  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (f.q) count++;
    if (f.category) count++;
    if (f.destination) count++;
    if (f.theme) count++;
    if (f.max_budget) count++;
    if (f.days) count++;
    if (f.has_departures === "true") count++;
    if (f.sort && f.sort !== "popular") count++;
    return count;
  }, [f]);

  const totalPages = data?.total ? Math.ceil(data.total / query.page_size) : 1;
  const currentPage = query.page;

  return (
    <div className={styles.packagesPage}>
      <div className={styles.container}>
        {/* ── 1. Premium Editorial Hero Section ──────────────────────── */}
        <section className={styles.heroSection} aria-label="Packages Header">
          <div className={styles.heroGlowLeft} aria-hidden="true" />
          <div className={styles.heroGlowRight} aria-hidden="true" />
          <div className={styles.heroPattern} aria-hidden="true" />

          <div className={styles.heroContent}>
            <div className={styles.heroBadge}>
              <span className={styles.heroBadgeIcon} aria-hidden="true">✦</span>
              <span>Curated Luxury Itineraries</span>
            </div>

            <h1 className={styles.heroTitle}>
              Discover Your Next <span className={styles.heroTitleAccent}>Extraordinary Journey</span>
            </h1>

            <p className={styles.heroDescription}>
              Immerse yourself in handpicked luxury itineraries, bespoke private departures, and
              breathtaking experiences curated across India and the world's most captivating destinations.
            </p>

            {formattedDestinationName && (
              <div className={styles.destinationHeroPill}>
                <span aria-hidden="true">📍</span>
                <span>Featuring Journeys in {formattedDestinationName}</span>
                <button
                  type="button"
                  className={styles.clearDestBtn}
                  onClick={() => removeFilter("destination")}
                  title="Clear destination filter"
                  aria-label="Clear destination filter"
                >
                  ✕
                </button>
              </div>
            )}
          </div>
        </section>

        {/* ── 2. Exactly 8 Original Category Pills ────────────────────── */}
        <div className={styles.categoryBarContainer} aria-label="Travel Categories">
          <div className={styles.categoryScrollWrap}>
            {CATEGORIES.map((cat) => {
              const isActive = cat.id === "" ? !f.category : activeCategory?.id === cat.id;
              return (
                <button
                  key={cat.id || "all"}
                  type="button"
                  className={`${styles.categoryPill} ${isActive ? styles.categoryPillActive : ""}`}
                  onClick={() => set("category", cat.id)}
                  aria-pressed={isActive}
                >
                  <span className={styles.categoryIcon} aria-hidden="true">{cat.icon}</span>
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* ── 3. Luxury Filter & Search Control Panel ─────────────────── */}
        <div className={styles.filterPanel}>
          {/* Main Search Row */}
          <div className={styles.searchHeaderRow}>
            <div className={styles.searchBarWrapper}>
              <span className={styles.searchIcon} aria-hidden="true">🔍</span>
              <input
                type="text"
                className={styles.searchInput}
                value={f.q || ""}
                onChange={(e) => set("q", e.target.value)}
                placeholder="Search by destination, package name, or keyword..."
                aria-label="Search tour packages"
              />
              {f.q && (
                <button
                  type="button"
                  className={styles.clearSearchBtn}
                  onClick={() => removeFilter("q")}
                  aria-label="Clear search text"
                >
                  ✕
                </button>
              )}
            </div>

            <div className={styles.searchActionsWrap}>
              <button
                type="button"
                className={`${styles.filterToggleBtn} ${isFilterOpen ? styles.filterToggleActive : ""}`}
                onClick={() => setIsFilterOpen(!isFilterOpen)}
                aria-expanded={isFilterOpen}
              >
                <span aria-hidden="true">⚙️</span>
                <span>{isFilterOpen ? "Hide Filters" : "Filter Journeys"}</span>
                {activeFilterCount > 0 && (
                  <span className={styles.filterBadgeCount}>{activeFilterCount}</span>
                )}
              </button>

              <div className={styles.sortSelectWrap}>
                <span aria-hidden="true">⇅</span>
                <select
                  className={styles.sortSelect}
                  value={f.sort || "popular"}
                  onChange={(e) => set("sort", e.target.value)}
                  aria-label="Sort packages by"
                >
                  <option value="popular">Most Popular</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                  <option value="duration">Duration</option>
                  <option value="newest">Newest First</option>
                </select>
              </div>
            </div>
          </div>

          {/* Expandable Advanced Filters Grid */}
          {isFilterOpen && (
            <div className={styles.filterExpandGrid}>
              {/* Theme Filter */}
              <div className={styles.fieldGroup}>
                <label className={styles.fieldLabel} htmlFor="theme-select">
                  <span>🎨</span> Theme
                </label>
                <select
                  id="theme-select"
                  className={styles.selectInput}
                  value={f.theme || ""}
                  onChange={(e) => set("theme", e.target.value)}
                >
                  <option value="">All Themes</option>
                  {THEMES.map((t) => (
                    <option key={t} value={t}>
                      {t.charAt(0).toUpperCase() + t.slice(1)}
                    </option>
                  ))}
                </select>
              </div>

              {/* Max Budget Filter */}
              <div className={styles.fieldGroup}>
                <label className={styles.fieldLabel} htmlFor="budget-input">
                  <span>💰</span> Max Budget (₹)
                </label>
                <input
                  id="budget-input"
                  type="number"
                  min="0"
                  step="5000"
                  className={styles.customInput}
                  placeholder="e.g. 50000"
                  value={f.max_budget || ""}
                  onChange={(e) => set("max_budget", e.target.value)}
                />
                <div className={styles.quickPillsWrap}>
                  {BUDGET_PRESETS.map((bp) => (
                    <button
                      key={bp.label}
                      type="button"
                      className={`${styles.quickPill} ${(f.max_budget || "") === bp.value ? styles.quickPillActive : ""}`}
                      onClick={() => set("max_budget", bp.value)}
                    >
                      {bp.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Duration Filter */}
              <div className={styles.fieldGroup}>
                <label className={styles.fieldLabel} htmlFor="days-input">
                  <span>⏱️</span> Duration (Days)
                </label>
                <input
                  id="days-input"
                  type="number"
                  min="1"
                  className={styles.customInput}
                  placeholder="Exact days (e.g. 5)"
                  value={f.days || ""}
                  onChange={(e) => set("days", e.target.value)}
                />
                <div className={styles.quickPillsWrap}>
                  {DURATION_PRESETS.map((dp) => (
                    <button
                      key={dp.label}
                      type="button"
                      className={`${styles.quickPill} ${(f.days || "") === dp.value ? styles.quickPillActive : ""}`}
                      onClick={() => set("days", dp.value)}
                    >
                      {dp.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Destination Filter */}
              <div className={styles.fieldGroup}>
                <label className={styles.fieldLabel} htmlFor="dest-slug-input">
                  <span>📍</span> Destination
                </label>
                <input
                  id="dest-slug-input"
                  type="text"
                  className={styles.customInput}
                  placeholder="e.g. kashmir, goa, bali"
                  value={f.destination || ""}
                  onChange={(e) => set("destination", e.target.value.toLowerCase().trim())}
                />
              </div>
            </div>
          )}

          {/* Filter Footer: Guaranteed Departures & Reset */}
          <div className={styles.filterFooterRow}>
            <label className={styles.departuresToggle}>
              <input
                type="checkbox"
                className={styles.checkboxCustom}
                checked={f.has_departures === "true"}
                onChange={(e) => set("has_departures", e.target.checked ? "true" : "")}
              />
              <span>🗓️ Guaranteed Group Departures Only</span>
            </label>

            {activeFilterCount > 0 && (
              <button
                type="button"
                className={styles.resetAllBtn}
                onClick={clearAllFilters}
              >
                <span>↺</span>
                <span>Reset All Filters</span>
              </button>
            )}
          </div>
        </div>

        {/* ── Active Filters Chips Bar ───────────────────────────────── */}
        {activeFilterCount > 0 && (
          <div className={styles.activeFiltersBar} aria-label="Active Filters">
            <span className={styles.activeFiltersLabel}>Active:</span>
            {f.q && (
              <span className={styles.filterTag}>
                <span>Search: "{f.q}"</span>
                <button
                  type="button"
                  className={styles.removeTagBtn}
                  onClick={() => removeFilter("q")}
                  aria-label="Remove search filter"
                >
                  ✕
                </button>
              </span>
            )}
            {activeCategory && activeCategory.id !== "" && (
              <span className={styles.filterTag}>
                <span>Category: {activeCategory.label}</span>
                <button
                  type="button"
                  className={styles.removeTagBtn}
                  onClick={() => removeFilter("category")}
                  aria-label="Remove category filter"
                >
                  ✕
                </button>
              </span>
            )}
            {f.destination && (
              <span className={styles.filterTag}>
                <span>Destination: {formattedDestinationName || f.destination}</span>
                <button
                  type="button"
                  className={styles.removeTagBtn}
                  onClick={() => removeFilter("destination")}
                  aria-label="Remove destination filter"
                >
                  ✕
                </button>
              </span>
            )}
            {f.theme && (
              <span className={styles.filterTag}>
                <span>Theme: {f.theme.charAt(0).toUpperCase() + f.theme.slice(1)}</span>
                <button
                  type="button"
                  className={styles.removeTagBtn}
                  onClick={() => removeFilter("theme")}
                  aria-label="Remove theme filter"
                >
                  ✕
                </button>
              </span>
            )}
            {f.max_budget && (
              <span className={styles.filterTag}>
                <span>Max Budget: ₹{Number(f.max_budget).toLocaleString("en-IN")}</span>
                <button
                  type="button"
                  className={styles.removeTagBtn}
                  onClick={() => removeFilter("max_budget")}
                  aria-label="Remove budget filter"
                >
                  ✕
                </button>
              </span>
            )}
            {f.days && (
              <span className={styles.filterTag}>
                <span>Duration: {f.days} Days</span>
                <button
                  type="button"
                  className={styles.removeTagBtn}
                  onClick={() => removeFilter("days")}
                  aria-label="Remove duration filter"
                >
                  ✕
                </button>
              </span>
            )}
            {f.has_departures === "true" && (
              <span className={styles.filterTag}>
                <span>Group Departures</span>
                <button
                  type="button"
                  className={styles.removeTagBtn}
                  onClick={() => removeFilter("has_departures")}
                  aria-label="Remove group departures filter"
                >
                  ✕
                </button>
              </span>
            )}
            {f.sort && f.sort !== "popular" && (
              <span className={styles.filterTag}>
                <span>
                  Sort:{" "}
                  {f.sort === "price_asc"
                    ? "Price Low-High"
                    : f.sort === "price_desc"
                    ? "Price High-Low"
                    : f.sort === "duration"
                    ? "Duration"
                    : "Newest"}
                </span>
                <button
                  type="button"
                  className={styles.removeTagBtn}
                  onClick={() => removeFilter("sort")}
                  aria-label="Reset sort"
                >
                  ✕
                </button>
              </span>
            )}
          </div>
        )}

        {/* ── 4. Results Header & Count ──────────────────────────────── */}
        <div className={styles.resultsHeader}>
          <div className={styles.resultsCount}>
            <span>Showing</span>
            <span className={styles.countNumber}>{data?.total ?? 0}</span>
            <span>handpicked luxury {data?.total === 1 ? "journey" : "journeys"}</span>
          </div>
        </div>

        {/* ── 5. Package Cards Grid / States ──────────────────────────── */}
        {loading ? (
          <div className={styles.packagesGrid} aria-busy="true">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className={styles.skeletonCard}>
                <div className={styles.skeletonImage} />
                <div className={styles.skeletonBody}>
                  <div className={styles.skeletonLine} style={{ width: "35%", height: 16 }} />
                  <div className={styles.skeletonLine} style={{ width: "85%", height: 22 }} />
                  <div className={styles.skeletonLine} style={{ width: "60%", height: 14 }} />
                  <div
                    className={styles.skeletonLine}
                    style={{ width: "40%", height: 26, marginTop: "auto" }}
                  />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className={styles.emptyStateContainer} role="alert">
            <div className={styles.emptyIconCircle}>⚠️</div>
            <h2 className={styles.emptyTitle}>Unable to Load Journeys</h2>
            <p className={styles.emptyDescription}>
              {error || "An unexpected error occurred while retrieving travel packages. Please check your connection and try again."}
            </p>
            <button type="button" className={styles.emptyActionBtn} onClick={run}>
              <span>↺</span>
              <span>Try Again</span>
            </button>
          </div>
        ) : data?.items?.length ? (
          <>
            <div className={styles.packagesGrid}>
              {data.items.map((pkg) => (
                <PackageCard key={pkg.id} pkg={pkg} />
              ))}
            </div>

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <nav className={styles.paginationContainer} aria-label="Pagination">
                <button
                  type="button"
                  className={styles.pageBtn}
                  disabled={currentPage <= 1}
                  onClick={() => {
                    set("page", currentPage - 1);
                    window.scrollTo({ top: 380, behavior: "smooth" });
                  }}
                  aria-label="Previous page"
                >
                  ← Prev
                </button>

                {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pageNum) => (
                  <button
                    key={pageNum}
                    type="button"
                    className={`${styles.pageBtn} ${pageNum === currentPage ? styles.pageBtnActive : ""}`}
                    onClick={() => {
                      set("page", pageNum);
                      window.scrollTo({ top: 380, behavior: "smooth" });
                    }}
                    aria-current={pageNum === currentPage ? "page" : undefined}
                  >
                    {pageNum}
                  </button>
                ))}

                <button
                  type="button"
                  className={styles.pageBtn}
                  disabled={currentPage >= totalPages}
                  onClick={() => {
                    set("page", currentPage + 1);
                    window.scrollTo({ top: 380, behavior: "smooth" });
                  }}
                  aria-label="Next page"
                >
                  Next →
                </button>
              </nav>
            )}
          </>
        ) : (
          <div className={styles.emptyStateContainer}>
            <div className={styles.emptyIconCircle}>🧭</div>
            <h2 className={styles.emptyTitle}>No Journeys Match Your Filters</h2>
            <p className={styles.emptyDescription}>
              We couldn't find any travel packages matching your selected criteria. Try adjusting your
              search keywords, resetting your filters, or exploring all our curated itineraries.
            </p>
            <button
              type="button"
              className={styles.emptyActionBtn}
              onClick={clearAllFilters}
            >
              <span>↺</span>
              <span>Clear All Filters</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
