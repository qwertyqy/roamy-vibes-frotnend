import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useWishlistStore } from "../../store/wishlistStore";
import { getPackage, getDestination } from "../../services/package.service";
import { getDepartureDetail } from "../../services/departure.service";
import PackageCard from "../../components/common/PackageCard";
import { DestinationCard } from "../Destinations/Destinations";
import Loader from "../../components/common/Loader";
import styles from "./Wishlist.module.css";

export default function Wishlist() {
  const navigate = useNavigate();
  const slugs = useWishlistStore((s) => s.slugs);
  const toggleWishlist = useWishlistStore((s) => s.toggle);
  const [packages, setPackages] = useState([]);
  const [destinations, setDestinations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [initialized, setInitialized] = useState(false);
  const [filterTab, setFilterTab] = useState("all"); // "all" | "packages" | "destinations"

  useEffect(() => {
    let cancelled = false;
    if (slugs.length === 0) {
      setPackages([]);
      setDestinations([]);
      setLoading(false);
      setInitialized(true);
      return () => {
        cancelled = true;
      };
    }

    if (!initialized) {
      setLoading(true);
    }

    Promise.allSettled(
      slugs.map(async (slug) => {
        if (slug.startsWith("dep-")) {
          const d = await getDepartureDetail(slug.replace("dep-", ""));
          return d?.package ? { type: "package", data: { ...d.package, slug } } : null;
        }
        try {
          const pkg = await getPackage(slug);
          if (pkg && pkg.id) return { type: "package", data: pkg };
        } catch (_) {
          // not a package, fallback to destination
        }
        try {
          const dest = await getDestination(slug);
          if (dest && dest.id) return { type: "destination", data: dest };
        } catch (_) {
          // not found
        }
        return null;
      })
    ).then((rs) => {
      if (cancelled) return;
      const valid = rs
        .filter((r) => r.status === "fulfilled" && r.value)
        .map((r) => r.value);
      const pkgs = valid.filter((v) => v.type === "package").map((v) => v.data);
      const dests = valid.filter((v) => v.type === "destination").map((v) => v.data);

      setPackages(pkgs);
      setDestinations(dests);
      setLoading(false);
      setInitialized(true);
    });

    return () => {
      cancelled = true;
    };
  }, [slugs]);

  const totalCount = packages.length + destinations.length;

  // Keep selected filter tab valid if items in a category are removed
  useEffect(() => {
    if (filterTab === "packages" && packages.length === 0) setFilterTab("all");
    if (filterTab === "destinations" && destinations.length === 0) setFilterTab("all");
  }, [filterTab, packages.length, destinations.length]);

  const handleDestinationClick = (dest) => {
    const crumbs = dest.breadcrumbs || [];
    const segments = [...crumbs.map((c) => c.slug), dest.slug];
    navigate(`/destinations/${segments.join("/")}`);
  };

  return (
    <div className={styles.wishlistPage}>
      {/* ── A. Premium Wishlist Hero ── */}
      <section className={styles.hero} aria-labelledby="wishlist-hero-title">
        <div className={styles.heroGlowLeft} aria-hidden="true" />
        <div className={styles.heroGlowRight} aria-hidden="true" />
        <div className={styles.heroPattern} aria-hidden="true" />

        <div className={styles.heroInner}>
          <div>
            <div className={styles.badge}>
              <span className={styles.badgeHeart} aria-hidden="true">♥</span>
              <span>Saved Experiences</span>
            </div>
            <h1 id="wishlist-hero-title" className={styles.title}>
              My <span className={styles.titleAccent}>Wishlist</span>
            </h1>
            <p className={styles.subtitle}>
              Keep your handpicked holiday packages and dream destinations organized while you
              compare routes, dates, and experiences.
            </p>
          </div>

          <div className={styles.heroMetaCol}>
            <div className={styles.savedCountCard} aria-label="Saved items count">
              <div className={styles.savedCountIcon} aria-hidden="true">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                </svg>
              </div>
              <div>
                <span className={styles.savedCountValue}>{loading && !initialized ? slugs.length : totalCount}</span>
                <span className={styles.savedCountLabel}>
                  {(loading && !initialized ? slugs.length : totalCount) === 1
                    ? "Saved Package"
                    : "Saved Packages"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className={styles.mainWrap}>
        {/* ── Filter Tabs when items exist ── */}
        {!loading && totalCount > 0 && (
          <div className={styles.controlsBar}>
            <div className={styles.tabsRow} role="tablist" aria-label="Wishlist category filters">
              <button
                type="button"
                className={`${styles.tabBtn} ${filterTab === "all" ? styles.tabBtnActive : ""}`}
                onClick={() => setFilterTab("all")}
                role="tab"
                aria-selected={filterTab === "all"}
              >
                All Saved ({totalCount})
              </button>
              {packages.length > 0 && (
                <button
                  type="button"
                  className={`${styles.tabBtn} ${filterTab === "packages" ? styles.tabBtnActive : ""}`}
                  onClick={() => setFilterTab("packages")}
                  role="tab"
                  aria-selected={filterTab === "packages"}
                >
                  Tour Packages ({packages.length})
                </button>
              )}
              {destinations.length > 0 && (
                <button
                  type="button"
                  className={`${styles.tabBtn} ${filterTab === "destinations" ? styles.tabBtnActive : ""}`}
                  onClick={() => setFilterTab("destinations")}
                  role="tab"
                  aria-selected={filterTab === "destinations"}
                >
                  Destinations ({destinations.length})
                </button>
              )}
            </div>

            <Link to="/packages" className={styles.exploreLink}>
              <span>Explore More Packages</span>
              <span aria-hidden="true">&rarr;</span>
            </Link>
          </div>
        )}

        {/* ── Loading / Empty / Saved Items ── */}
        {loading && !initialized ? (
          <div className={styles.stateCard}>
            <Loader label="Loading your saved journeys..." />
          </div>
        ) : totalCount === 0 ? (
          <div className={styles.emptyCard}>
            <div className={styles.emptyIcon} aria-hidden="true">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
              </svg>
            </div>
            <h2 className={styles.emptyTitle}>Your next adventure starts here.</h2>
            <p className={styles.emptyText}>
              You haven&apos;t saved any trips yet. Explore our curated holiday packages and tap the
              heart icon to bookmark your favourites for later.
            </p>
            <div className={styles.emptyActions}>
              <Link to="/packages" className="btn primary">
                Explore Packages &rarr;
              </Link>
              <Link to="/destinations" className="btn">
                Browse Destinations
              </Link>
            </div>
          </div>
        ) : (
          <>
            {/* Saved Destinations Section */}
            {(filterTab === "all" || filterTab === "destinations") && destinations.length > 0 && (
              <section className={styles.sectionBlock} aria-label="Saved destinations">
                <h2 className={styles.sectionTitle}>
                  <span className={styles.sectionIcon} aria-hidden="true">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                      <circle cx="12" cy="10" r="3" />
                    </svg>
                  </span>
                  <span>Saved Destinations ({destinations.length})</span>
                </h2>
                <div className={styles.grid}>
                  {destinations.map((d, index) => (
                    <div
                      key={d.id}
                      className={styles.savedCardItem}
                      style={{ animationDelay: `${Math.min(index, 6) * 50}ms` }}
                    >
                      <DestinationCard
                        dest={d}
                        index={index}
                        onClick={() => handleDestinationClick(d)}
                      />
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Saved Packages Section */}
            {(filterTab === "all" || filterTab === "packages") && packages.length > 0 && (
              <section className={styles.sectionBlock} aria-label="Saved tour packages">
                <h2 className={styles.sectionTitle}>
                  <span className={styles.sectionIcon} aria-hidden="true">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z" />
                    </svg>
                  </span>
                  <span>Saved Tour Packages ({packages.length})</span>
                </h2>
                <div className={styles.grid}>
                  {packages.map((pkg, index) => (
                    <div
                      key={pkg.id}
                      className={styles.savedCardItem}
                      style={{ animationDelay: `${Math.min(index, 6) * 50}ms` }}
                    >
                      <PackageCard pkg={pkg} />
                      <div className={styles.removeBar}>
                        <button
                          type="button"
                          className={styles.removeBtn}
                          onClick={() => toggleWishlist(pkg.slug)}
                          aria-label={`Remove ${pkg.title} from wishlist`}
                        >
                          <span aria-hidden="true">♥</span>
                          <span>Remove from Wishlist</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </div>
  );
}
