import { useState, useCallback, useEffect, useRef } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import useDestinations from "../../hooks/useDestinations";
import ErrorState from "../../components/common/ErrorState";
import IndiaMap from "../../components/destinations/IndiaMap";
import PackageCard from "../../components/common/PackageCard";
import { useWishlistStore } from "../../store/wishlistStore";
import { formatINR } from "../../utils/formatter";
import { resolveImageUrl, whatsappLink } from "../../utils/helper";
import { searchPackages } from "../../services/package.service";
import { getPublicDepartures } from "../../services/departure.service";
import { WHATSAPP_NUMBER } from "../../config/api";
import DepartureCard from "../GroupTours/DepartureCard";
import { groupToursTranslations } from "../../locales/groupTours";
import styles from "./Destinations.module.css";

/* ── constants ─────────────────────────────────────── */
const ROOT_TABS = [
  { value: "", label: "All Destinations" },
  { value: "india", label: "India" },
  { value: "international", label: "International" },
  { value: "cruises", label: "Cruises" },
];

const INTERNATIONAL_REGIONS = [
  { slug: "asia", label: "Asia" },
  { slug: "europe-region", label: "Europe" },
  { slug: "africa", label: "Africa" },
  { slug: "america", label: "America" },
  { slug: "pacific", label: "Pacific" },
  { slug: "island-region", label: "Island" },
  { slug: "middle-east", label: "Middle East" },
];

/* ── helper: update page title & meta description ─── */
function setDocumentMeta(title, description) {
  document.title = title;
  let meta = document.querySelector('meta[name="description"]');
  if (!meta) {
    meta = document.createElement("meta");
    meta.name = "description";
    document.head.appendChild(meta);
  }
  meta.setAttribute("content", description);
}

/* ── helper: badge CSS class by destination type ──── */
function getTypeBadgeClass(type) {
  const t = (type || "").toLowerCase();
  if (t === "city") return styles.badgeCity;
  if (t === "state") return styles.badgeState;
  if (t === "zone") return styles.badgeZone;
  if (t === "country") return styles.badgeCountry;
  return styles.badgeRegion;
}

/* ── Skeleton Loading Grid ────────────────────────── */
function DestinationsSkeleton() {
  return (
    <div className={styles.destinationsGrid}>
      {Array.from({ length: 8 }).map((_, i) => (
        <div
          key={i}
          className={styles.skeletonCard}
          style={{ animationDelay: `${i * 50}ms` }}
        >
          <div className={styles.shimmer} />
          <div className={styles.skeletonBadge} />
          <div className={styles.skeletonTitle} />
          <div className={styles.skeletonRow}>
            <div className={styles.skeletonLine} />
            <div className={styles.skeletonLine} />
          </div>
        </div>
      ))}
    </div>
  );
}

/* ── Destination Card ─────────────────────────────── */
export function DestinationCard({ dest, onClick, index = 0 }) {
  const [imgLoaded, setImgLoaded] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const wished = useWishlistStore((s) => s.slugs.includes(dest.slug));
  const toggleWishlist = useWishlistStore((s) => s.toggle);

  const isComingSoon = Boolean(dest.is_coming_soon);
  const hasPackages = dest.package_count > 0;
  const pkgText = isComingSoon
    ? "Coming soon"
    : hasPackages
    ? `${dest.package_count} package${dest.package_count === 1 ? "" : "s"}`
    : "0 packages";
  const priceText =
    !isComingSoon && hasPackages && dest.min_price
      ? `From ${formatINR(dest.min_price)}`
      : "";
  const rawImageUrl = dest.cover_image || dest.image_url || dest.hero_image;
  const imageUrl = resolveImageUrl(rawImageUrl);
  const showFallback = !imageUrl || imgFailed;

  const countryOrType =
    dest.country || (dest.type ? dest.type.toUpperCase() : "");

  return (
    <div
      className={styles.card}
      onClick={onClick}
      style={{ animationDelay: `${index * 50}ms` }}
      tabIndex={0}
      role="button"
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onClick();
        }
      }}
      aria-label={`View ${dest.name} tours and packages`}
    >
      {/* 1. Full-bleed image with lazy loading and blur-up */}
      <div className={styles.imageWrapper}>
        {showFallback ? (
          <div className={styles.fallbackGradient}>
            <svg
              className={styles.fallbackIcon}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="10" />
              <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
            </svg>
            <span style={{ fontSize: "0.85rem", opacity: 0.9 }}>Roamy Vibes Curated</span>
          </div>
        ) : (
          <>
            {!imgLoaded && <div className={styles.imagePlaceholder} />}
            <img
              src={imageUrl}
              alt={dest.name}
              loading="lazy"
              onLoad={() => setImgLoaded(true)}
              onError={() => setImgFailed(true)}
              className={`${styles.cardImage} ${
                imgLoaded ? styles.imageLoaded : styles.imageLoading
              }`}
            />
          </>
        )}
      </div>

      {/* 2. Bottom dark gradient */}
      <div className={styles.gradientOverlay} />

      {/* 3. Wishlist heart button */}
      <button
        type="button"
        className={`${styles.wishlistBtn} ${
          wished ? styles.wishlistBtnActive : ""
        }`}
        aria-label={wished ? `Remove ${dest.name} from wishlist` : `Save ${dest.name} to wishlist`}
        onClick={(e) => {
          e.stopPropagation();
          toggleWishlist(dest.slug);
        }}
      >
        <svg
          className={styles.wishlistIcon}
          viewBox="0 0 24 24"
          fill={wished ? "currentColor" : "none"}
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
        </svg>
      </button>

      {/* 4. Name, Country/Type, Stats & Explore Button over gradient */}
      <div className={styles.cardContent}>
        {countryOrType && (
          <div className={styles.metaRow}>
            <span className={styles.countryBadge}>{countryOrType}</span>
          </div>
        )}
        <h3 className={styles.destinationName}>{dest.name}</h3>
        {dest.description && (
          <p className={styles.cardDescription}>
            {dest.description}
          </p>
        )}
        <div className={styles.statsRow}>
          <span className={styles.packageCount}>{pkgText}</span>
          {dest.upcoming_departures_count > 0 && (
            <span className={styles.departureTag}>
              • {dest.upcoming_departures_count} departure{dest.upcoming_departures_count === 1 ? "" : "s"}
            </span>
          )}
          {priceText && <span className={styles.priceTag}>{priceText}</span>}
        </div>
        <div className={styles.exploreBtn} aria-hidden="true">
          <span>Explore Destination</span>
          <span>&rarr;</span>
        </div>
      </div>
    </div>
  );
}

/* ── Full Hierarchy Breadcrumb (Home → Destinations → ...) ── */
function Breadcrumb({ crumbs, currentName, onNavigate }) {
  return (
    <nav className={styles.breadcrumbNav} aria-label="Destinations hierarchy breadcrumb">
      {/* 1. Home Link */}
      <Link to="/home" className={styles.crumbLink} title="Roamy Vibes Home">
        <span aria-hidden="true">🏠</span>
        <span>Home</span>
      </Link>

      <span className={styles.crumbSeparator} aria-hidden="true">›</span>

      {/* 2. Destinations Root Link */}
      <Link
        to="/destinations"
        className={crumbs.length === 0 && !currentName ? styles.crumbCurrent : styles.crumbLink}
        onClick={(e) => {
          if (crumbs.length > 0 || currentName) {
            e.preventDefault();
            onNavigate(-1);
          }
        }}
        title="Explore all destinations"
      >
        <span>📍</span>
        <span>Destinations</span>
      </Link>

      {/* 3. Intermediate Hierarchy Ancestor Links (Country, Zone, State) */}
      {crumbs.map((c, idx) => (
        <span key={c.slug || idx} style={{ display: "inline-flex", alignItems: "center" }}>
          <span className={styles.crumbSeparator} aria-hidden="true">›</span>
          <span
            onClick={() => onNavigate(idx)}
            className={styles.crumbLink}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onNavigate(idx);
              }
            }}
            title={`View ${c.name}`}
          >
            {c.name}
          </span>
        </span>
      ))}

      {/* 4. Active Destination (Highlighted) */}
      {currentName && (
        <span style={{ display: "inline-flex", alignItems: "center" }}>
          <span className={styles.crumbSeparator} aria-hidden="true">›</span>
          <span className={styles.crumbCurrent} aria-current="page">{currentName}</span>
        </span>
      )}
    </nav>
  );
}

/* ── Destination Detail Hero Spotlight (Phase 5B) ─────────── */
function DestinationDetailHero({ current, onExplorePackages }) {
  const rawImageUrl = current.cover_image || current.image_url || current.hero_image;
  const imageUrl = resolveImageUrl(rawImageUrl);
  const minPriceText = current.min_price ? `From ${formatINR(current.min_price)}` : null;
  const packageCount = current.package_count || 0;
  const departuresCount = current.upcoming_departures_count || 0;

  return (
    <div className={styles.detailHero}>
      {/* Background Image Layer with Fallback & Gradient */}
      <div className={styles.detailHeroBgWrapper}>
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={current.name}
            className={styles.detailHeroBgImg}
          />
        ) : (
          <div className={styles.fallbackGradient} />
        )}
        <div className={styles.detailHeroOverlay} />
        <div className={styles.detailHeroAtmosphere} />
      </div>

      <div className={styles.detailHeroContent}>
        {/* Type & Location Badge */}
        <div className={styles.detailMetaRow}>
          <span className={`${styles.spotlightTypeBadge} ${getTypeBadgeClass(current.type)}`}>
            {current.type ? current.type.toUpperCase() : "DESTINATION"}
          </span>
          {current.country && (
            <span className={styles.detailParentBadge}>
              📍 {current.country}
            </span>
          )}
        </div>

        {/* Title */}
        <h1 className={styles.detailHeroTitle}>{current.name}</h1>

        {/* Verified Database Description */}
        {current.description && (
          <p className={styles.detailHeroDesc}>{current.description}</p>
        )}

        {/* Key Metrics Bar */}
        <div className={styles.detailStatsBar}>
          <div className={styles.detailStatItem}>
            <span className={styles.statIcon}>📦</span>
            <span className={styles.statLabel}>
              {packageCount > 0
                ? `${packageCount} Curated Package${packageCount === 1 ? "" : "s"}`
                : current.is_coming_soon
                ? "New Itineraries Coming Soon"
                : "0 Curated Packages"}
            </span>
          </div>

          {minPriceText && (
            <div className={styles.detailStatItem}>
              <span className={styles.statIcon}>💎</span>
              <span className={styles.statLabel}>
                Starting at <strong className={styles.statPriceHighlight}>{minPriceText}</strong>
              </span>
            </div>
          )}

          {departuresCount > 0 && (
            <div className={styles.detailStatItem}>
              <span className={styles.statIcon}>🗓️</span>
              <span className={styles.statLabel}>
                <strong style={{ color: "#38bdf8" }}>{departuresCount}</strong> Guaranteed Departure{departuresCount === 1 ? "" : "s"}
              </span>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className={styles.detailActionsRow}>
          {packageCount > 0 && (
            <button
              type="button"
              className={styles.detailPrimaryBtn}
              onClick={onExplorePackages}
            >
              <span>Explore {packageCount} Packages</span>
              <span aria-hidden="true">&darr;</span>
            </button>
          )}

          {WHATSAPP_NUMBER && (
            <a
              href={whatsappLink(
                WHATSAPP_NUMBER,
                `Hi Roamy Vibes, I am planning a holiday to ${current.name}. Could you share bespoke itineraries?`
              )}
              target="_blank"
              rel="noreferrer"
              className={styles.detailWhatsAppBtn}
            >
              <span aria-hidden="true">💬</span>
              <span>Ask a Specialist</span>
            </a>
          )}
        </div>
      </div>
    </div>
  );
}

/* ── Friendly 404 / Not Found State ───────────────── */
function DestinationNotFound({ onReset }) {
  return (
    <div className={styles.notFoundCard}>
      <svg
        className={styles.notFoundIcon}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="10" />
        <path d="M16 16s-1.5-2-4-2-4 2-4 2" />
        <line x1="9" y1="9" x2="9.01" y2="9" />
        <line x1="15" y1="9" x2="15.01" y2="9" />
      </svg>
      <h2 className={styles.notFoundTitle}>Destination Not Found</h2>
      <p className={styles.notFoundText}>
        We couldn't find a travel destination matching this URL. It may have
        been moved or the link might be incomplete.
      </p>
      <button className="btn primary" onClick={onReset}>
        &larr; Back to all Destinations
      </button>
    </div>
  );
}

/* ── Coming Soon / Empty state ────────────────────── */
function ComingSoon({ name }) {
  return (
    <div
      className="card card-body"
      style={{ textAlign: "center", padding: "40px 24px", borderRadius: 16 }}
    >
      <h3 style={{ marginBottom: 8 }}>Coming Soon</h3>
      <p className="muted" style={{ marginBottom: 20 }}>
        We are crafting exclusive travel itineraries and verified departures for <strong>{name}</strong>. Be the first to receive updates!
      </p>
      <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
        <Link to="/contact" className="btn primary sm">
          Enquire About {name}
        </Link>
        <button
          className="btn secondary sm"
          onClick={() =>
            alert(`We will notify you when packages for ${name} become available!`)
          }
        >
          Notify Me
        </button>
      </div>
    </div>
  );
}

/* ── Main Component ───────────────────────────────── */
export default function Destinations() {
  const navigate = useNavigate();
  const location = useLocation();

  const {
    roots,
    current,
    children,
    breadcrumbs,
    loading,
    error,
    isNotFound,
    navigateTo,
    fetchDetail,
    search,
    resolvePath,
    refresh,
  } = useDestinations();

  // ── Parse clean URL segments ────────────────────────
  // e.g. /destinations/india/south-india/tamil-nadu/madurai
  const pathParts = location.pathname
    .replace(/^\/destinations\/?/, "")
    .split("/")
    .filter(Boolean);

  const activeSlug = pathParts.length > 0 ? pathParts[pathParts.length - 1] : null;
  const rootSegment = pathParts.length > 0 ? pathParts[0] : "";
  const isAtRoot = pathParts.length === 0;

  // ── Synchronize destination with URL ────────────────
  useEffect(() => {
    navigateTo(activeSlug);
  }, [activeSlug, navigateTo]);

  // ── Search State with 300ms Debounce & Keyboard Nav ─
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const searchInputRef = useRef(null);

  // Debounce input by 300ms
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Perform search when debouncedQuery changes
  useEffect(() => {
    const q = debouncedQuery.trim();
    if (!q) {
      setSuggestions([]);
      setIsSearching(false);
      setShowDropdown(false);
      setHighlightedIndex(-1);
      return;
    }

    setIsSearching(true);
    let cancelled = false;

    search(q).then((results) => {
      if (!cancelled) {
        setSuggestions(results || []);
        setIsSearching(false);
        setShowDropdown(true);
        setHighlightedIndex(-1);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [debouncedQuery, search]);

  // Select a suggestion and navigate directly to its full canonical hierarchy path
  const handleSelectSuggestion = useCallback(
    async (item) => {
      setShowDropdown(false);
      setSearchQuery("");
      setSuggestions([]);

      const targetPath = await resolvePath(item.slug);
      navigate(targetPath || `/destinations/${item.slug}`);
    },
    [resolvePath, navigate]
  );

  // Keyboard navigation for suggestions
  const handleSearchKeyDown = (e) => {
    if (!showDropdown || suggestions.length === 0) {
      if (e.key === "Escape") {
        setShowDropdown(false);
      }
      return;
    }

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        prev < suggestions.length - 1 ? prev + 1 : 0
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        prev > 0 ? prev - 1 : suggestions.length - 1
      );
    } else if (e.key === "Enter") {
      e.preventDefault();
      const target =
        highlightedIndex >= 0
          ? suggestions[highlightedIndex]
          : suggestions[0];
      if (target) {
        handleSelectSuggestion(target);
      }
    } else if (e.key === "Escape") {
      e.preventDefault();
      setShowDropdown(false);
      setHighlightedIndex(-1);
    }
  };

  // ── Top Tab Active State matching current URL ────────
  let activeTab = "";
  if (!isAtRoot) {
    if (rootSegment === "india") activeTab = "india";
    else if (rootSegment === "international") activeTab = "international";
    else if (rootSegment === "cruises") activeTab = "cruises";
    else if (current?.breadcrumbs?.length > 0) {
      const topSlug = current.breadcrumbs[0]?.slug;
      if (topSlug === "india" || topSlug === "international" || topSlug === "cruises") {
        activeTab = topSlug;
      }
    }
  }

  // Active region sub-tab under International
  let activeRegion = "";
  if (activeTab === "international" && pathParts.length >= 2) {
    activeRegion = pathParts[1];
  }

  // ── Update Page Title and Meta Description per level ─
  useEffect(() => {
    if (isNotFound) {
      setDocumentMeta(
        "Destination Not Found | Roamy Vibes",
        "The requested travel destination could not be found. Explore all available destinations on Roamy Vibes."
      );
    } else if (isAtRoot) {
      setDocumentMeta(
        "Curated Destinations | Roamy Vibes Tours & Travels",
        "Discover extraordinary travel destinations across India, International continents, and luxury cruises with Roamy Vibes."
      );
    } else if (current) {
      const title = `${current.name} Tours & Travel Packages | Roamy Vibes`;
      const desc =
        current.description ||
        `Explore top attractions, authentic itineraries, and tour packages in ${current.name} with Roamy Vibes.`;
      setDocumentMeta(title, desc);
    }
  }, [isNotFound, isAtRoot, current]);

  // ── Drill-down navigation: Strictly preserves every hierarchy level ─
  const drillInto = useCallback(
    async (slug) => {
      const targetPath = await resolvePath(slug);
      navigate(targetPath || `/destinations/${slug}`);
    },
    [resolvePath, navigate]
  );

  // ── Handle top tab click ─────────────────────────────
  const handleTabClick = useCallback(
    (tabValue) => {
      setSearchQuery("");
      setShowDropdown(false);
      if (!tabValue) {
        navigate("/destinations");
      } else {
        navigate(`/destinations/${tabValue}`);
      }
    },
    [navigate]
  );

  // ── Handle International region chip click ───────────
  const handleRegionClick = useCallback(
    (regionSlug) => {
      setSearchQuery("");
      setShowDropdown(false);
      if (activeRegion === regionSlug) {
        navigate("/destinations/international");
      } else {
        drillInto(regionSlug);
      }
    },
    [activeRegion, drillInto, navigate]
  );

  // ── Handle breadcrumb navigation ──────────────────────
  const handleBreadcrumbNav = useCallback(
    (crumbIndex) => {
      setSearchQuery("");
      setShowDropdown(false);
      if (crumbIndex === -1) {
        navigate("/destinations");
      } else {
        const targetCrumbs = breadcrumbs.slice(0, crumbIndex + 1);
        const path = `/destinations/${targetCrumbs.map((c) => c.slug).join("/")}`;
        navigate(path);
      }
    },
    [breadcrumbs, navigate]
  );

  // ── Handle Reset ─────────────────────────────────────
  const handleReset = useCallback(() => {
    setSearchQuery("");
    setShowDropdown(false);
    navigate("/destinations");
  }, [navigate]);

  // ── View Mode: "map" or "card" (only applicable at top-level India) ─
  const [viewMode, setViewMode] = useState("map");

  // ── Click on State in Map -> go to /destinations/india/<zone>/<state> ─
  const handleSelectStateFromMap = useCallback(
    (state) => {
      const zoneSlug = state.zoneSlug || "south-india";
      navigate(`/destinations/india/${zoneSlug}/${state.slug}`);
    },
    [navigate]
  );

  // ── Filter cards for root level ───────────────────────
  const rootFiltered = isAtRoot
    ? activeTab
      ? roots.filter((r) => r.slug === activeTab)
      : roots
    : [];

  const cardsToShow = isAtRoot ? rootFiltered : children;
  const currentName = current?.name || "";
  const currentSlug = current?.slug || "";
  const hasPackages = (current?.package_count || 0) > 0;
  const hasChildren = (children || []).length > 0;

  // ── Fetch packages directly whenever destination has packages ─
  const [destPackages, setDestPackages] = useState([]);
  const [packagesLoading, setPackagesLoading] = useState(false);

  useEffect(() => {
    if (currentSlug && hasPackages) {
      setPackagesLoading(true);
      searchPackages({ destination: currentSlug, page_size: 12 })
        .then((res) => {
          setDestPackages(res?.items || []);
        })
        .catch(() => {
          setDestPackages([]);
        })
        .finally(() => {
          setPackagesLoading(false);
        });
    } else {
      setDestPackages([]);
    }
  }, [currentSlug, hasPackages]);

  // ── Fetch group departures for current destination ──
  const [destDepartures, setDestDepartures] = useState([]);
  useEffect(() => {
    if (currentSlug) {
      getPublicDepartures({ destination: currentSlug, page_size: 6 })
        .then((res) => {
          setDestDepartures(res?.items || []);
        })
        .catch(() => {
          setDestDepartures([]);
        });
    } else {
      setDestDepartures([]);
    }
  }, [currentSlug]);

  const scrollToPackages = () => {
    const el = document.getElementById("packages-section");
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    } else {
      navigate(`/packages?destination=${currentSlug}`);
    }
  };

  // Determine sub-heading title based on hierarchy level
  const getSubHeadingTitle = () => {
    if (!current) return "Curated Destinations";
    const type = (current.type || "").toLowerCase();
    if (type === "country") return `Explore ${current.name} by Region`;
    if (type === "zone" || type === "region") return `States & Territories in ${current.name}`;
    if (type === "state") return `Cities & Key Destinations in ${current.name}`;
    return `Destinations in ${current.name}`;
  };

  // Check if side-by-side India map should be shown (only at root India level)
  const showIndiaMapSideBySide = pathParts.length === 1 && rootSegment === "india" && viewMode === "map";

  return (
    <div className="container section">
      {/* ─── 1. Complete Hierarchy Breadcrumbs (Home → Destinations → ...) ─── */}
      <Breadcrumb
        crumbs={breadcrumbs}
        currentName={!isAtRoot ? currentName : ""}
        onNavigate={handleBreadcrumbNav}
      />

      {/* ─── 2. Hero Section ─── */}
      {isAtRoot ? (
        /* Root Destinations Hero Banner */
        <div className={styles.heroBanner}>
          <div className={styles.heroGlow} aria-hidden="true" />
          <div className={styles.heroContent}>
            <div className={styles.heroBadge}>
              <span className={styles.heroBadgeIcon}>✦</span>
              <span>Global & Domestic Expeditions</span>
            </div>

            <h1 className={styles.heroTitle}>
              Curated Destinations, <span className={styles.heroTitleAccent}>Extraordinary Escapes</span>
            </h1>

            <p className={styles.heroSubtitle}>
              From the tranquil backwaters of Kerala and sacred heritage temples of Tamil Nadu to exotic overseas retreats—explore handpicked destinations crafted for discerning travelers.
            </p>

            {/* Search Bar with 300ms Debounce & Live Suggestions */}
            <div className={styles.searchSection}>
              <div className={styles.searchBarWrapper}>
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
                  ref={searchInputRef}
                  type="text"
                  className={styles.searchInput}
                  placeholder="Search state, city, region, or country..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onFocus={() => {
                    if (suggestions.length > 0) setShowDropdown(true);
                  }}
                  onBlur={() => {
                    setTimeout(() => setShowDropdown(false), 200);
                  }}
                  onKeyDown={handleSearchKeyDown}
                  aria-label="Search destinations"
                  aria-autocomplete="list"
                  aria-expanded={showDropdown}
                  aria-controls="destinations-suggestions-list"
                  aria-activedescendant={
                    highlightedIndex >= 0 ? `dest-option-${highlightedIndex}` : undefined
                  }
                />
                {searchQuery && (
                  <button
                    className={styles.clearSearchBtn}
                    onClick={() => {
                      setSearchQuery("");
                      setSuggestions([]);
                      setShowDropdown(false);
                      searchInputRef.current?.focus();
                    }}
                    aria-label="Clear search query"
                  >
                    &times;
                  </button>
                )}
              </div>

              {/* Live suggestions dropdown */}
              {showDropdown && (
                <ul
                  id="destinations-suggestions-list"
                  className={styles.suggestionsDropdown}
                  role="listbox"
                  aria-label="Destination suggestions"
                >
                  {isSearching ? (
                    <li className={styles.noSuggestions} role="status">Searching destinations...</li>
                  ) : suggestions.length > 0 ? (
                    suggestions.map((item, index) => {
                      const badgeClass = getTypeBadgeClass(item.type);
                      const isSelected = index === highlightedIndex;
                      return (
                        <li
                          id={`dest-option-${index}`}
                          key={item.id}
                          className={`${styles.suggestionItem} ${
                            isSelected ? styles.suggestionItemActive : ""
                          }`}
                          onMouseDown={(e) => {
                            e.preventDefault();
                            handleSelectSuggestion(item);
                          }}
                          role="option"
                          aria-selected={isSelected}
                        >
                          <div className={styles.suggestionHeader}>
                            <span className={styles.suggestionName}>{item.name}</span>
                            <span className={`${styles.suggestionBadge} ${badgeClass}`}>
                              {item.type}
                            </span>
                          </div>
                          {item.path && (
                            <span className={styles.suggestionPath}>{item.path}</span>
                          )}
                        </li>
                      );
                    })
                  ) : (
                    <li className={styles.noSuggestions}>
                      No destinations found for "{debouncedQuery}"
                    </li>
                  )}
                </ul>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* Level-Specific Luxury Destination Hero Spotlight (Phase 5B) */
        !isNotFound && current && (
          <DestinationDetailHero
            current={current}
            onExplorePackages={scrollToPackages}
          />
        )
      )}

      {/* ─── 3. Top Category Tabs: All | India | International | Cruises (Root & Category Level) ─── */}
      {(isAtRoot || pathParts.length <= 1) && (
        <div className={styles.tabsWrapper} role="tablist" aria-label="Destinations Category Tabs">
          {ROOT_TABS.map((tab) => (
            <button
              key={tab.label}
              className={`${styles.tabPill} ${activeTab === tab.value ? styles.tabPillActive : ""}`}
              onClick={() => handleTabClick(tab.value)}
              role="tab"
              aria-selected={activeTab === tab.value}
            >
              <span>{tab.value === "india" ? "🇮🇳" : tab.value === "international" ? "✈️" : tab.value === "cruises" ? "🚢" : "🌍"}</span>
              <span>{tab.label}</span>
            </button>
          ))}
        </div>
      )}

      {/* ─── 4. International Region Sub-tabs (when International is active) ─── */}
      {activeTab === "international" && (isAtRoot || pathParts.length <= 2) && (
        <div className={styles.regionTabsWrapper} aria-label="International Regions">
          {INTERNATIONAL_REGIONS.map((r) => (
            <button
              key={r.slug}
              className={`${styles.regionPill} ${activeRegion === r.slug ? styles.regionPillActive : ""}`}
              onClick={() => handleRegionClick(r.slug)}
            >
              {r.label}
            </button>
          ))}
        </div>
      )}

      {/* ─── 5. Main Content Area ─── */}
      {isNotFound ? (
        <DestinationNotFound onReset={handleReset} />
      ) : loading ? (
        <DestinationsSkeleton />
      ) : error ? (
        <ErrorState message={error} onRetry={refresh} />
      ) : (
        <>
          {/* Result Count and View Mode Toggle Bar (Only shown at root India level) */}
          {pathParts.length === 1 && rootSegment === "india" && (
            <div className={styles.countBar}>
              <span className={styles.countText}>
                {cardsToShow.length} regions in India
              </span>

              <div
                className={styles.viewToggleGroup}
                role="group"
                aria-label="Layout view toggle"
              >
                <button
                  type="button"
                  className={`${styles.viewToggleBtn} ${
                    viewMode === "map" ? styles.viewToggleBtnActive : ""
                  }`}
                  onClick={() => setViewMode("map")}
                  aria-pressed={viewMode === "map"}
                >
                  <span>🗺️</span> Map view
                </button>
                <button
                  type="button"
                  className={`${styles.viewToggleBtn} ${
                    viewMode === "card" ? styles.viewToggleBtnActive : ""
                  }`}
                  onClick={() => setViewMode("card")}
                  aria-pressed={viewMode === "card"}
                >
                  <span>🗂️</span> Card view
                </button>
              </div>
            </div>
          )}

          {/* ── A. Side-by-Side Map Layout (Only at root India level with map view) ── */}
          {showIndiaMapSideBySide ? (
            <div className={styles.indiaSideBySide}>
              {/* Left Column: Interactive India Map */}
              <div className={styles.indiaMapCol}>
                <IndiaMap
                  onSelectState={handleSelectStateFromMap}
                  selectedSlug={activeSlug}
                />
              </div>

              {/* Right Column: Zone Cards */}
              <div className={styles.indiaCardsCol}>
                {cardsToShow.length > 0 && (
                  <div className={styles.destinationsGrid}>
                    {cardsToShow.map((d, index) => (
                      <DestinationCard
                        key={d.id}
                        dest={d}
                        index={index}
                        onClick={() => drillInto(d.slug)}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* ── B. Full-Width Responsive Hierarchy Views ── */
            <>
              {/* Child Destinations Cards Grid (when children exist) */}
              {cardsToShow.length > 0 && (
                <div style={{ marginBottom: 40 }}>
                  {!isAtRoot && (
                    <div className={styles.sectionBlockHeader}>
                      <div className={styles.sectionBadge}>
                        <span>✦</span>
                        <span>Explore Sub-Destinations</span>
                      </div>
                      <h2 className={styles.sectionTitle}>{getSubHeadingTitle()}</h2>
                      <p className={styles.sectionSubtitle}>
                        Select a destination below to explore local attractions, highlights, and specialized travel routes.
                      </p>
                    </div>
                  )}

                  <div className={styles.destinationsGrid}>
                    {cardsToShow.map((d, index) => (
                      <DestinationCard
                        key={d.id}
                        dest={d}
                        index={index}
                        onClick={() => drillInto(d.slug)}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Empty state when node has neither children nor packages */}
              {!isAtRoot && !hasChildren && !hasPackages && (
                <ComingSoon name={currentName} />
              )}

              {/* Package Discovery Showcase Section (Phase 5B Requirement) */}
              {!isAtRoot && destPackages.length > 0 && (
                <section
                  className={styles.packagesSectionWrapper}
                  id="packages-section"
                  aria-labelledby="packages-section-title"
                >
                  <div className={styles.sectionBlockHeader}>
                    <div className={styles.sectionBadge}>
                      <span>✦</span>
                      <span>Curated Itineraries</span>
                    </div>
                    <h2 className={styles.sectionTitle} id="packages-section-title">
                      Featured Tour Packages in {currentName}
                    </h2>
                    <p className={styles.sectionSubtitle}>
                      Bespoke holiday packages with transparent pricing, verified hotels, and dedicated local assistance.
                    </p>
                  </div>

                  {packagesLoading ? (
                    <p className="muted">Loading packages for {currentName}...</p>
                  ) : (
                    <>
                      <div className={styles.packagesGrid}>
                        {destPackages.map((pkg) => (
                          <PackageCard key={pkg.id} pkg={pkg} />
                        ))}
                      </div>

                      <div className={styles.viewAllPackagesBar}>
                        <Link
                          to={`/packages?destination=${currentSlug}`}
                          className={styles.viewAllPackagesBtn}
                        >
                          <span>Browse All {current?.package_count || destPackages.length} Packages in {currentName}</span>
                          <span aria-hidden="true">&rarr;</span>
                        </Link>
                      </div>
                    </>
                  )}
                </section>
              )}

              {/* Group Departures in Destination Showcase */}
              {!isAtRoot && destDepartures.length > 0 && (
                <div className={styles.departuresBox}>
                  <div className={styles.departuresHeader}>
                    <div>
                      <h3 className={styles.departuresTitle}>🗓️ Guaranteed Group Departures in {currentName}</h3>
                      <p className={styles.departuresDesc}>Fixed-date group departures with verified tour leaders across {currentName}.</p>
                    </div>
                    <Link to={`/group-tours?destination=${currentSlug}`} className="btn secondary sm" style={{ textDecoration: "none" }}>
                      View all group departures &rarr;
                    </Link>
                  </div>
                  <div className={styles.packagesGrid}>
                    {destDepartures.map((dep) => (
                      <DepartureCard
                        key={dep.id}
                        departure={dep}
                        t={groupToursTranslations.en}
                        onViewDetails={() => navigate(`/packages/${dep.package?.slug}?departure=${dep.id}`)}
                        onReserve={() => navigate(`/packages/${dep.package?.slug}?departure=${dep.id}&book=true`)}
                        onWaitlist={() => navigate(`/group-tours?destination=${currentSlug}`)}
                        onEnquire={() => {
                          window.open(whatsappLink("919876543210", `Hi, I am interested in group tour ${dep.package?.title} in ${currentName} on ${dep.start_date}`), "_blank");
                        }}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* City Level Parent Backlink */}
              {!isAtRoot && !hasChildren && breadcrumbs.length > 0 && (
                <div style={{ marginTop: 36, textAlign: "center" }}>
                  <button
                    type="button"
                    className="btn secondary sm"
                    onClick={() => handleBreadcrumbNav(breadcrumbs.length - 1)}
                  >
                    &larr; Back to {breadcrumbs[breadcrumbs.length - 1].name}
                  </button>
                </div>
              )}

              {/* Empty root filter message */}
              {isAtRoot && cardsToShow.length === 0 && (
                <div
                  className="card card-body"
                  style={{ textAlign: "center", padding: "32px 16px", borderRadius: 14 }}
                >
                  <h3>No destinations found</h3>
                  <button
                    className="btn secondary sm"
                    onClick={handleReset}
                    style={{ marginTop: 12 }}
                  >
                    Show all destinations
                  </button>
                </div>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}
