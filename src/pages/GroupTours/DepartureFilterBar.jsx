import { useState } from "react";
import { formatINR } from "../../utils/formatter";
import styles from "./GroupTours.module.css";

export default function DepartureFilterBar({
  filters,
  facets,
  config,
  lang = "en",
  t,
  onFilterChange,
  onClearFilters,
  onRemoveFilter,
}) {
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const selectedTags = filters.tags ? filters.tags.split(",").filter(Boolean) : [];

  const toggleTag = (tag) => {
    let next;
    if (selectedTags.includes(tag)) {
      next = selectedTags.filter((x) => x !== tag);
    } else {
      next = [...selectedTags, tag];
    }
    onFilterChange("tags", next.join(","));
  };

  // 1. Merge active configured cities + real departure cities from facets (deduplicated)
  const activeCities = (config?.cities || []).filter((c) => c.active !== false);
  const facetCities = facets?.departure_cities || [];
  const cityMap = new Map();
  for (const fc of facetCities) {
    cityMap.set(fc.value.toLowerCase(), { value: fc.value, count: fc.count || 0 });
  }
  for (const c of activeCities) {
    const key = c.name.toLowerCase();
    if (!cityMap.has(key)) {
      cityMap.set(key, { value: c.name, count: 0 });
    }
  }
  const cities = Array.from(cityMap.values()).sort((a, b) => a.value.localeCompare(b.value));

  // 2. Dynamic filter tags from config (where show_in_filter=true and active=true)
  const availableTags = (config?.filter_tags || []).filter((t) => t.active !== false && t.show_in_filter !== false);

  // 3. Dynamic Tour Leader languages in use from config
  const leaderLanguages = config?.languages_in_use || [];

  const months = facets?.months || [];
  const destinations = facets?.destinations || [];
  const maxBudgetPaise = facets?.price_range?.max || 5000000;
  const minBudgetPaise = facets?.price_range?.min || 500000;

  // Compute active filter chips
  const activeChips = [];
  if (filters.q) {
    activeChips.push({ key: "q", label: `Search: "${filters.q}"` });
  }
  if (filters.category) {
    const catNames = {
      spiritual: "Spiritual",
      domestic: "Domestic Adventure",
      friends: "Friends Holiday",
      couple: "Couple & Honeymoon",
      family: "Family Holiday",
      international: "International",
      "luxury-wellness": "Luxury Wellness & Spa",
    };
    activeChips.push({
      key: "category",
      label: `Category: ${catNames[filters.category] || filters.category}`,
    });
  }
  if (filters.month) {
    const m = months.find((x) => x.month === filters.month);
    activeChips.push({ key: "month", label: m ? m.label || m.month : filters.month });
  }
  if (filters.departure_city) {
    activeChips.push({ key: "departure_city", label: `City: ${filters.departure_city}` });
  }
  if (filters.destination) {
    const d = destinations.find((x) => x.slug === filters.destination);
    activeChips.push({ key: "destination", label: `Destination: ${d ? d.name : filters.destination}` });
  }
  if (filters.max_price) {
    activeChips.push({ key: "max_price", label: `Under ${formatINR(Number(filters.max_price))}` });
  }
  if (filters.days) {
    activeChips.push({ key: "days", label: `${filters.days} Days` });
  }
  if (filters.leader_language) {
    const langObj = leaderLanguages.find((l) => l.code.toLowerCase() === filters.leader_language.toLowerCase());
    activeChips.push({ key: "leader_language", label: `Guide: ${langObj ? (langObj.native_name || langObj.name) : filters.leader_language}` });
  }
  if (filters.guaranteed_only === "true") {
    activeChips.push({ key: "guaranteed_only", label: t.guaranteedOnly });
  }
  if (filters.available_only === "true") {
    activeChips.push({ key: "available_only", label: t.availableOnly });
  }
  selectedTags.forEach((tagSlug) => {
    const tagObj = availableTags.find((t) => t.slug === tagSlug);
    const tagLabel = tagObj?.labels?.[lang] || tagObj?.labels?.en || t.tags?.[tagSlug] || tagSlug;
    activeChips.push({ key: `tag:${tagSlug}`, label: tagLabel });
  });

  const renderFilterFields = () => (
    <>
      <div className={styles.filterGrid}>
        {/* Month Filter */}
        <div className={styles.filterField}>
          <label className={styles.filterLabel}>{t.month}</label>
          <select
            className={styles.filterSelect}
            value={filters.month || ""}
            onChange={(e) => onFilterChange("month", e.target.value)}
          >
            <option value="">{t.allMonths}</option>
            {months.map((m) => (
              <option key={m.month} value={m.month}>
                {m.label || m.month} ({m.count})
              </option>
            ))}
          </select>
        </div>

        {/* Departure City Filter */}
        <div className={styles.filterField}>
          <label className={styles.filterLabel}>{t.departureCity}</label>
          <select
            className={styles.filterSelect}
            value={filters.departure_city || ""}
            onChange={(e) => onFilterChange("departure_city", e.target.value)}
          >
            <option value="">{t.allCities}</option>
            {cities.map((c) => (
              <option key={c.value} value={c.value}>
                {c.value} {c.count ? `(${c.count})` : ""}
              </option>
            ))}
          </select>
        </div>

        {/* Destination Tree Picker */}
        <div className={styles.filterField}>
          <label className={styles.filterLabel}>{t.destination}</label>
          <select
            className={styles.filterSelect}
            value={filters.destination || ""}
            onChange={(e) => onFilterChange("destination", e.target.value)}
          >
            <option value="">{t.allDestinations}</option>
            {destinations.map((d) => (
              <option key={d.slug} value={d.slug}>
                {d.name} ({d.count})
              </option>
            ))}
          </select>
        </div>

        {/* Budget Slider */}
        <div className={styles.filterField}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <label className={styles.filterLabel}>{t.budget}</label>
            <span className={styles.budgetValuePill}>
              {filters.max_price ? formatINR(Number(filters.max_price)) : "Any"}
            </span>
          </div>
          <input
            type="range"
            aria-label={t.budget}
            min={minBudgetPaise}
            max={maxBudgetPaise}
            step={50000}
            value={filters.max_price || maxBudgetPaise}
            onChange={(e) => onFilterChange("max_price", e.target.value)}
            style={{ width: "100%", accentColor: "var(--teal, #0e9ead)", cursor: "pointer" }}
          />
        </div>

        {/* Duration / Days Filter */}
        <div className={styles.filterField}>
          <label className={styles.filterLabel}>{t.durationDays}</label>
          <select
            className={styles.filterSelect}
            value={filters.days || ""}
            onChange={(e) => onFilterChange("days", e.target.value)}
          >
            <option value="">All Durations</option>
            <option value="4">4 Days</option>
            <option value="5">5 Days</option>
            <option value="6">6 Days</option>
            <option value="7">7 Days</option>
            <option value="8">8 Days+</option>
          </select>
        </div>

        {/* Tour Leader Language Filter */}
        <div className={styles.filterField}>
          <label className={styles.filterLabel}>Tour Leader Language</label>
          <select
            className={styles.filterSelect}
            value={filters.leader_language || ""}
            onChange={(e) => onFilterChange("leader_language", e.target.value)}
          >
            <option value="">All Languages</option>
            {leaderLanguages.map((l) => (
              <option key={l.code} value={l.code}>
                {l.name} {l.native_name ? `(${l.native_name})` : ""}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Tour Type Chips (Dynamic from Admin Tour Tags) */}
      {availableTags.length > 0 && (
        <div style={{ marginTop: 12 }}>
          <label className={styles.filterLabel}>{t.tourType}</label>
          <div className={styles.tagChipsRow}>
            {availableTags.map((tag) => {
              const isSelected = selectedTags.includes(tag.slug);
              const label = tag.labels?.[lang] || tag.labels?.en || tag.slug;
              return (
                <button
                  key={tag.slug}
                  type="button"
                  className={`${styles.tagChip} ${isSelected ? styles.tagChipActive : ""}`}
                  style={isSelected ? { backgroundColor: tag.colour || "var(--primary)", borderColor: tag.colour || "var(--primary)", color: "#fff" } : {}}
                  onClick={() => toggleTag(tag.slug)}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Switches & Reset Row */}
      <div className={styles.switchRow}>
        <label className={styles.switchLabel}>
          <input
            type="checkbox"
            checked={filters.guaranteed_only === "true"}
            onChange={(e) => onFilterChange("guaranteed_only", e.target.checked ? "true" : "")}
          />
          <span>{t.guaranteedOnly}</span>
        </label>

        <label className={styles.switchLabel}>
          <input
            type="checkbox"
            checked={filters.available_only === "true"}
            onChange={(e) => onFilterChange("available_only", e.target.checked ? "true" : "")}
          />
          <span>{t.availableOnly}</span>
        </label>

        <button
          type="button"
          className={styles.clearAllBtn}
          style={{ marginLeft: "auto" }}
          onClick={onClearFilters}
        >
          {t.clearFilters}
        </button>
      </div>
    </>
  );

  return (
    <div>
      {/* Desktop Filter Panel */}
      <div className={styles.filterPanel}>{renderFilterFields()}</div>

      {/* Active Filter Chips */}
      {activeChips.length > 0 && (
        <div className={styles.activeFiltersWrap}>
          <span className={styles.activeLabel}>{t.activeFilters}</span>
          {activeChips.map((c) => (
            <span key={c.key} className={styles.filterChip}>
              {c.label}
              <button
                type="button"
                className={styles.chipCloseBtn}
                onClick={() => onRemoveFilter(c.key)}
                aria-label={`Remove filter ${c.label}`}
              >
                ×
              </button>
            </span>
          ))}
          <button type="button" className={styles.clearAllBtn} onClick={onClearFilters}>
            {t.clearFilters}
          </button>
        </div>
      )}

      {/* Mobile Drawer Trigger (if on small screen) */}
      <div className={styles.mobileFilterToggleWrap}>
        <button
          type="button"
          className={styles.btnOutline}
          style={{ width: "100%", padding: "10px 14px", fontWeight: 600 }}
          onClick={() => setMobileDrawerOpen(true)}
        >
          ⚙️ Open Filters {activeChips.length > 0 ? `(${activeChips.length})` : ""}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileDrawerOpen && (
        <div className={styles.drawerOverlay} onClick={() => setMobileDrawerOpen(false)}>
          <div className={styles.drawerContent} onClick={(e) => e.stopPropagation()}>
            <div className={styles.drawerHeader}>
              <h3 style={{ margin: 0, fontSize: "1.2rem", fontWeight: 700 }}>Filter Departures</h3>
              <button
                type="button"
                className={styles.drawerCloseBtn}
                onClick={() => setMobileDrawerOpen(false)}
              >
                ×
              </button>
            </div>
            <div className={styles.drawerBody}>
              {renderFilterFields()}
            </div>
            <div className={styles.drawerFooter}>
              <button
                type="button"
                className={styles.btnOutline}
                style={{ flex: 1 }}
                onClick={() => {
                  onClearFilters();
                  setMobileDrawerOpen(false);
                }}
              >
                Reset
              </button>
              <button
                type="button"
                className={styles.btnPrimary}
                style={{ flex: 1 }}
                onClick={() => setMobileDrawerOpen(false)}
              >
                Apply Filters
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
