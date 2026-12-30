import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import useApi from "../../hooks/useApi";
import { searchPackages, listCategories } from "../../services/package.service";
import PackageCard from "../common/PackageCard";
import Loader from "../common/Loader";
import ErrorState from "../common/ErrorState";
import EmptyState from "../common/EmptyState";
import styles from "./PopularPackages.module.css";

const CATEGORY_ICONS = {
  all: "✨",
  spiritual: "🛕",
  domestic: "🧗",
  friends: "👥",
  couple: "💑",
  family: "👨‍👩‍👧‍👦",
  international: "🌍",
  "luxury-wellness": "🍸",
  luxury: "🍸",
};

// Fallback category list conforming to Phase 4C specifications
const DEFAULT_CATEGORIES = [
  { key: "spiritual", label: "Spiritual" },
  { key: "domestic", label: "Domestic Adventure" },
  { key: "friends", label: "Friends Holiday" },
  { key: "couple", label: "Couple & Honeymoon" },
  { key: "family", label: "Family Holiday" },
  { key: "international", label: "International" },
  { key: "luxury-wellness", label: "Luxury Wellness & Spa" },
];

export default function PopularPackages() {
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const [category, setCategory] = useState(""); // empty string = All

  // Fetch dynamic categories from MySQL backend
  useEffect(() => {
    listCategories()
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          const activeCats = data
            .filter((c) => c.status !== "INACTIVE")
            .map((c) => ({
              key: c.slug,
              label: c.name,
              id: c.id,
            }));
          if (activeCats.length > 0) {
            setCategories(activeCats);
          }
        }
      })
      .catch(() => {
        // Keep DEFAULT_CATEGORIES on error
      });
  }, []);

  const query = { page_size: 8, sort: "popular" };
  if (category) query.category = category;
  const { data, loading, error, run } = useApi(() => searchPackages(query), [category]);

  return (
    <div className={styles.wrapper}>
      {/* ── Section Header ─────────────────────────────────────── */}
      <div className={styles.sectionHeader}>
        <div className={styles.sectionBadge}>
          <span>✦</span>
          <span>Curated Travel Experiences</span>
        </div>
        <h2 className={styles.sectionTitle}>
          Explore Our <span className={styles.titleAccent}>Popular Packages</span>
        </h2>
        <p className={styles.sectionSubtitle}>
          Handpicked luxury itineraries, guaranteed departures, and bespoke journeys designed for unforgettable memories.
        </p>
        <div className={styles.decorativeLine} aria-hidden="true" />
      </div>

      {/* ── Category Filters Bar ───────────────────────────────── */}
      <div className={styles.filterBarWrapper}>
        <div className={styles.filterBar} role="tablist" aria-label="Package category filters">
          <button
            type="button"
            role="tab"
            aria-selected={category === ""}
            className={`${styles.filterBtn} ${category === "" ? styles.filterBtnActive : ""}`}
            onClick={() => setCategory("")}
          >
            <span aria-hidden="true">✨</span>
            <span>All Packages</span>
          </button>

          {categories.map((c) => {
            const icon = CATEGORY_ICONS[c.key] || "📍";
            const isActive = category === c.key;
            return (
              <button
                key={c.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`${styles.filterBtn} ${isActive ? styles.filterBtnActive : ""}`}
                onClick={() => setCategory(c.key)}
              >
                <span aria-hidden="true">{icon}</span>
                <span>{c.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Content: Loading, Error, Empty, and Grid ──────────── */}
      {loading && <Loader />}
      {error && <ErrorState message={error} onRetry={run} />}

      {data && data.items && data.items.length > 0 && (
        <div className={styles.grid}>
          {data.items.map((p) => (
            <PackageCard key={p.id} pkg={p} />
          ))}
        </div>
      )}

      {data && (!data.items || data.items.length === 0) && (
        <EmptyState
          title="No packages found for this category"
          description="Try selecting 'All Packages' or explore our custom group tours."
        />
      )}

      {/* ── Footer Link ────────────────────────────────────────── */}
      <div className={styles.footer}>
        <Link to="/packages" className={styles.viewAllBtn}>
          <span>View All Available Packages</span>
          <span className={styles.viewAllArrow}>&rarr;</span>
        </Link>
      </div>
    </div>
  );
}
