import React from "react";
import { Link, useLocation } from "react-router-dom";
import useMegaMenuData from "../../hooks/useMegaMenuData";
import styles from "./DestinationsMegaMenu.module.css";

/* Helper: Color-coded class for each India Zone */
function getZoneClass(slug) {
  const s = (slug || "").toLowerCase();
  if (s.includes("north-east")) return styles.zoneNorthEastIndia;
  if (s.includes("north")) return styles.zoneNorthIndia;
  if (s.includes("south")) return styles.zoneSouthIndia;
  if (s.includes("west")) return styles.zoneWestIndia;
  if (s.includes("east")) return styles.zoneEastIndia;
  if (s.includes("island")) return styles.zoneIslands;
  return "";
}

/* Helper: Color-coded class for each International / Cruise Column */
function getColClass(colId) {
  if (colId === "asia") return styles.colAsia;
  if (colId === "europe") return styles.colEurope;
  if (colId === "africa") return styles.colAfrica;
  if (colId === "america") return styles.colAmerica;
  if (colId === "pacific") return styles.colPacific;
  if (colId === "island") return styles.colIsland;
  if (colId === "middle-east") return styles.colMiddleEast;
  if (colId === "cruises") return styles.colCruises;
  return "";
}

export default function DestinationsMegaMenu({ onClose }) {
  const location = useLocation();
  const currentPath = location.pathname;
  const { data, loading } = useMegaMenuData();

  const isLinkActive = (path) => {
    if (!path) return false;
    return currentPath === path || currentPath === path + "/";
  };

  const isParentActive = (path) => {
    if (!path || path === "/destinations") return false;
    return currentPath === path || currentPath.startsWith(path + "/");
  };

  if (loading || !data) {
    return (
      <div className={styles.megaMenuWrapper} role="region" aria-label="Destinations Mega Menu">
        <div className={styles.scrollBody}>
          <div className={styles.skeletonGrid}>
            {Array.from({ length: 9 }).map((_, i) => (
              <div key={i} className={styles.skeletonCol}>
                <div className={styles.skeletonHeader}>
                  <div className={styles.shimmer} />
                </div>
                <div className={styles.skeletonLine}>
                  <div className={styles.shimmer} />
                </div>
                <div className={styles.skeletonLine}>
                  <div className={styles.shimmer} />
                </div>
                <div className={styles.skeletonLine}>
                  <div className={styles.shimmer} />
                </div>
                <div className={styles.skeletonLine}>
                  <div className={styles.shimmer} />
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className={styles.footerBar}>
          <span className={styles.footerTagline}>Loading curated destinations...</span>
        </div>
      </div>
    );
  }

  const { columns } = data;
  const indiaCol = columns.find((c) => c.id === "india");
  const otherCols = columns.filter((c) => c.id !== "india");

  const ZONE_ORDER = [
    "north-india",
    "south-india",
    "west-india",
    "east-india",
    "north-east-india",
    "islands-india",
    "islands",
  ];
  const sortedIndiaZones = [...(indiaCol?.zones || [])].sort((a, b) => {
    const idxA = ZONE_ORDER.indexOf(a.slug);
    const idxB = ZONE_ORDER.indexOf(b.slug);
    return (idxA === -1 ? 99 : idxA) - (idxB === -1 ? 99 : idxB);
  });

  return (
    <div
      className={styles.megaMenuWrapper}
      role="region"
      aria-label="Destinations Mega Menu"
    >
      {/* ── Internal Scrollable Body with Contained Overscroll ── */}
      <div className={styles.scrollBody}>
        <div className={styles.columnsGrid}>
          {/* 1. India Column (zones with states) */}
          {indiaCol && (
            <div className={`${styles.column} ${styles.indiaColumn}`}>
              <Link
                to={indiaCol.path}
                className={`${styles.columnTitle} ${isParentActive(indiaCol.path) ? styles.columnTitleActive : ""}`}
                onClick={onClose}
              >
                <span className={styles.flagIcon}>🇮🇳</span>
                <span>{indiaCol.title}</span>
              </Link>
              <div className={styles.indiaZonesGrid}>
                {sortedIndiaZones.map((zone) => {
                  const zoneClass = getZoneClass(zone.slug);
                  const isZoneActive = isParentActive(zone.path);
                  return (
                    <div key={zone.slug} className={`${styles.zoneBlock} ${zoneClass}`}>
                      <Link
                        to={zone.path}
                        className={`${styles.zoneTitle} ${isZoneActive ? styles.zoneTitleActive : ""}`}
                        onClick={onClose}
                      >
                        {zone.name}
                      </Link>
                      {zone.states && zone.states.length > 0 ? (
                        <ul className={styles.itemsList}>
                          {zone.states.map((st) => {
                            const isStateActive = isLinkActive(st.path);
                            return (
                              <li key={st.slug}>
                                <Link
                                  to={st.path}
                                  className={`${styles.stateLink} ${isStateActive ? styles.stateLinkActive : ""}`}
                                  onClick={onClose}
                                >
                                  {isStateActive && <span className={styles.activeDot} aria-hidden="true">◆</span>}
                                  <span>{st.name}</span>
                                </Link>
                              </li>
                            );
                          })}
                        </ul>
                      ) : (
                        <span className={styles.emptyText}>Explore zone</span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 2-9. Other 8 Columns: Asia, Europe, Africa, America, Pacific, Island, Middle East, Cruises */}
          {otherCols.map((col) => {
            let emoji = "🌍";
            if (col.id === "asia") emoji = "⛩️";
            else if (col.id === "europe") emoji = "🏰";
            else if (col.id === "middle-east") emoji = "🕌";
            else if (col.id === "island") emoji = "🏝️";
            else if (col.id === "cruises") emoji = "🚢";
            else if (col.id === "america") emoji = "🗽";
            else if (col.id === "africa") emoji = "🦁";
            else if (col.id === "pacific") emoji = "🦘";

            const colClass = getColClass(col.id);
            const isColActive = isParentActive(col.path);

            return (
              <div key={col.id} className={`${styles.column} ${colClass}`}>
                <Link
                  to={col.path}
                  className={`${styles.columnTitle} ${isColActive ? styles.columnTitleActive : ""}`}
                  onClick={onClose}
                >
                  <span className={styles.colEmoji}>{emoji}</span>
                  <span>{col.title}</span>
                  {col.isCruises && <span className={styles.cruiseBadge}>New</span>}
                </Link>
                {col.items && col.items.length > 0 ? (
                  <ul className={styles.itemsList}>
                    {col.items.map((item) => {
                      const isItemActive = isLinkActive(item.path);
                      return (
                        <li key={item.slug}>
                          <Link
                            to={item.path}
                            className={`${styles.itemLink} ${isItemActive ? styles.itemLinkActive : ""}`}
                            onClick={onClose}
                          >
                            {isItemActive && <span className={styles.activeDot} aria-hidden="true">◆</span>}
                            <span>{item.name}</span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <ul className={styles.itemsList}>
                    <li>
                      <Link
                        to={col.path}
                        className={`${styles.itemLink} ${isColActive ? styles.itemLinkActive : ""}`}
                        onClick={onClose}
                      >
                        {col.isCruises ? "Explore Sailings" : `Explore ${col.title}`}
                      </Link>
                    </li>
                    <li>
                      <span className={styles.emptyText}>Coming soon</span>
                    </li>
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Fixed Bottom Action Footer ─────────────────── */}
      <div className={styles.footerBar}>
        <div className={styles.footerTagline}>
          <span className={styles.footerSparkle}>✨</span>
          <span>Explore 50+ curated destinations with transparent pricing & custom itineraries.</span>
        </div>
        <div className={styles.footerActions}>
          <Link
            to="/contact"
            className="btn secondary sm"
            onClick={onClose}
          >
            Enquire Now
          </Link>
          <Link
            to="/packages"
            className="btn primary sm"
            onClick={onClose}
          >
            View All Packages
          </Link>
        </div>
      </div>
    </div>
  );
}
