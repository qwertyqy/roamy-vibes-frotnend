import React, { useState, useRef, useCallback } from "react";
import IndiaMapData from "@svg-maps/india";
import useIndiaMapData from "../../hooks/useIndiaMapData";
import { formatINR } from "../../utils/formatter";
import styles from "./IndiaMap.module.css";

// Maps @svg-maps/india 2-letter location IDs to destination tree state slugs
export const SVG_LOCATION_TO_SLUG = {
  an: "andaman-and-nicobar",
  ap: "andhra-pradesh",
  ar: "arunachal-pradesh",
  as: "assam",
  br: "bihar",
  ch: "chandigarh",
  ct: "chhattisgarh",
  dn: "dadra-and-nagar-haveli",
  dd: "dadra-and-nagar-haveli",
  dl: "delhi",
  ga: "goa-state",
  gj: "gujarat",
  hr: "haryana",
  hp: "himachal-pradesh",
  jk: "jammu-and-kashmir",
  jh: "jharkhand",
  ka: "karnataka",
  kl: "kerala-state",
  ld: "lakshadweep",
  mp: "madhya-pradesh",
  mh: "maharashtra",
  mn: "manipur",
  ml: "meghalaya",
  mz: "mizoram",
  nl: "nagaland",
  or: "odisha",
  py: "pondicherry-state",
  pb: "punjab",
  rj: "rajasthan-state",
  sk: "sikkim",
  tn: "tamil-nadu",
  tg: "telangana",
  tr: "tripura",
  up: "uttar-pradesh",
  ut: "uttarakhand",
  wb: "west-bengal",
};

// Fallback zone mapping in case state data is loading
const FALLBACK_ZONE_BY_SLUG = {
  "uttar-pradesh": "north-india",
  "uttarakhand": "north-india",
  "himachal-pradesh": "north-india",
  "ladakh-state": "north-india",
  "jammu-and-kashmir": "north-india",
  "punjab": "north-india",
  "haryana": "north-india",
  "delhi": "north-india",
  "chandigarh": "north-india",
  "tamil-nadu": "south-india",
  "kerala-state": "south-india",
  "karnataka": "south-india",
  "andhra-pradesh": "south-india",
  "telangana": "south-india",
  "pondicherry-state": "south-india",
  "goa-state": "west-india",
  "rajasthan-state": "west-india",
  "maharashtra": "west-india",
  "gujarat": "west-india",
  "dadra-and-nagar-haveli": "west-india",
  "west-bengal": "east-india",
  "odisha": "east-india",
  "bihar": "east-india",
  "jharkhand": "east-india",
  "madhya-pradesh": "east-india",
  "chhattisgarh": "east-india",
  "assam": "north-east-india",
  "sikkim": "north-east-india",
  "meghalaya": "north-east-india",
  "arunachal-pradesh": "north-east-india",
  "nagaland": "north-east-india",
  "manipur": "north-east-india",
  "mizoram": "north-east-india",
  "tripura": "north-east-india",
  "andaman-and-nicobar": "islands-india",
  "lakshadweep": "islands-india",
};

export default function IndiaMap({ onSelectState, selectedSlug = null }) {
  const { states } = useIndiaMapData();
  const [hovered, setHovered] = useState(null);
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });
  const containerRef = useRef(null);

  const handleMouseMove = useCallback((e) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    setTooltipPos({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top - 12,
    });
  }, []);

  const handleMouseEnter = useCallback((state, e) => {
    if (containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      setTooltipPos({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top - 12,
      });
    }
    setHovered(state);
  }, []);

  const handleFocus = useCallback((state, e) => {
    if (containerRef.current && e.target) {
      const rect = containerRef.current.getBoundingClientRect();
      const pathRect = e.target.getBoundingClientRect();
      setTooltipPos({
        x: pathRect.left - rect.left + pathRect.width / 2,
        y: pathRect.top - rect.top - 12,
      });
    }
    setHovered(state);
  }, []);

  const handleMouseLeave = useCallback(() => {
    setHovered(null);
  }, []);

  const locations = IndiaMapData?.locations || [];
  const viewBox = IndiaMapData?.viewBox || "0 0 612 696";

  return (
    <div
      ref={containerRef}
      className={styles.mapCard}
      onMouseMove={handleMouseMove}
      role="region"
      aria-label="Interactive India Map"
    >
      <div className={styles.mapHeader}>
        <h3 className={styles.mapTitle}>
          <span>🗺️</span> Interactive India Map
        </h3>
        <span className={styles.mapSubtitle}>Hover state to view packages</span>
      </div>

      <div className={styles.mapSvgWrapper}>
        <svg
          viewBox={viewBox}
          className={styles.svgMap}
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden={false}
          role="img"
          aria-label="Map of India with clickable states"
        >
          {locations.map((loc) => {
            const slug = SVG_LOCATION_TO_SLUG[loc.id] || loc.id;
            const apiState = states[slug];

            const name = apiState?.name || loc.name;
            const packageCount = apiState?.package_count || 0;
            const minPrice = apiState?.min_price || null;
            const zoneSlug =
              apiState?.zoneSlug ||
              FALLBACK_ZONE_BY_SLUG[slug] ||
              "south-india";
            const hasPackages = packageCount > 0;
            const isSelected = selectedSlug === slug;
            const isHovered = hovered?.slug === slug;

            const stateObj = {
              id: slug,
              slug,
              name,
              package_count: packageCount,
              min_price: minPrice,
              zoneSlug,
              hasPackages,
            };

            // Format tooltip text according to requirements:
            // "Tamil Nadu · 8 packages · From ₹6,999" (from API)
            // or "Coming soon" if 0 packages
            const tooltipText = hasPackages
              ? `${name} · ${packageCount} package${
                  packageCount === 1 ? "" : "s"
                } · From ${formatINR(minPrice)}`
              : `${name} · Coming soon`;

            let stateClass = styles.statePath;
            if (hasPackages) {
              stateClass += ` ${styles.stateWithPackages}`;
            } else {
              stateClass += ` ${styles.stateEmpty}`;
            }

            if (isSelected) {
              stateClass += ` ${styles.stateSelected}`;
            }
            if (isHovered) {
              stateClass += ` ${styles.stateHovered}`;
            }

            return (
              <path
                key={loc.id}
                id={slug}
                d={loc.path}
                className={stateClass}
                tabIndex={0}
                role="button"
                aria-label={tooltipText}
                onClick={() => onSelectState && onSelectState(stateObj)}
                onMouseEnter={(e) => handleMouseEnter(stateObj, e)}
                onMouseLeave={handleMouseLeave}
                onFocus={(e) => handleFocus(stateObj, e)}
                onBlur={handleMouseLeave}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    if (onSelectState) onSelectState(stateObj);
                  }
                }}
              />
            );
          })}
        </svg>

        {/* Floating Tooltip */}
        {hovered && (
          <div
            className={styles.tooltip}
            style={{
              left: `${tooltipPos.x}px`,
              top: `${tooltipPos.y}px`,
            }}
            role="tooltip"
          >
            {hovered.hasPackages ? (
              <span>
                <strong>{hovered.name}</strong> ·{" "}
                <span className={styles.tooltipHighlight}>
                  {hovered.package_count} package
                  {hovered.package_count === 1 ? "" : "s"}
                </span>{" "}
                · From {formatINR(hovered.min_price)}
              </span>
            ) : (
              <span>
                <strong>{hovered.name}</strong> ·{" "}
                <span className={styles.tooltipComingSoon}>Coming soon</span>
              </span>
            )}
            <div className={styles.tooltipArrow} />
          </div>
        )}
      </div>

      {/* Map Legend */}
      <div className={styles.mapLegend}>
        <div className={styles.legendItem}>
          <div className={`${styles.legendColor} ${styles.legendActive}`} />
          <span>Packages Available</span>
        </div>
        <div className={styles.legendItem}>
          <div className={`${styles.legendColor} ${styles.legendEmpty}`} />
          <span>Coming Soon</span>
        </div>
      </div>
    </div>
  );
}
