import { useEffect, useState } from "react";
import { PACKAGE_FALLBACK_IMAGE } from "../../utils/helper";
import styles from "../../pages/Packages/PackageDetail.module.css";

export default function PackageItineraryTimeline({ itinerary = [], packageTitle = "" }) {
  const [openDays, setOpenDays] = useState({ 1: true });

  useEffect(() => {
    if (itinerary.length > 0) {
      setOpenDays({ [itinerary[0].day]: true });
    }
  }, [packageTitle, itinerary.length]);

  if (!Array.isArray(itinerary) || itinerary.length === 0) return null;

  const allExpanded = itinerary.every((d) => Boolean(openDays[d.day]));

  const toggleDay = (dayNum) => {
    setOpenDays((prev) => ({
      ...prev,
      [dayNum]: !prev[dayNum],
    }));
  };

  const toggleAll = () => {
    if (allExpanded) {
      setOpenDays({});
    } else {
      const next = {};
      for (const d of itinerary) next[d.day] = true;
      setOpenDays(next);
    }
  };

  return (
    <section className={styles.sectionCard} data-reveal aria-labelledby="itinerary-heading">
      <div className={styles.sectionHeader}>
        <div>
          <h2 id="itinerary-heading" className={styles.sectionTitle}>
            <span className={styles.sectionTitleIcon} aria-hidden="true">🗺️</span>
            <span>Day-by-Day Itinerary</span>
          </h2>
          <p className={styles.sectionSubtitle}>
            Explore each day&apos;s curated route, activities, meals, and stays.
          </p>
        </div>

        <div className={styles.itineraryHeaderActions}>
          <span className={styles.galleryCountBadge}>
            {itinerary.length} {itinerary.length === 1 ? "Day" : "Days"}
          </span>
          {itinerary.length > 1 && (
            <button
              type="button"
              className={styles.itineraryExpandAllBtn}
              onClick={toggleAll}
            >
              {allExpanded ? "Collapse All" : "Expand All"}
            </button>
          )}
        </div>
      </div>

      <div className={styles.timelineWrapper}>
        {itinerary.map((d) => {
          const isOpen = Boolean(openDays[d.day]);
          const hasActivities = d.activities?.length > 0;
          const hasPlaces = d.places_visited?.length > 0;
          const hasMealsOrStay = Boolean(d.meals || d.accommodation);

          return (
            <div key={d.day} className={styles.timelineItem}>
              <div
                className={`${styles.timelineDayIndicator} ${isOpen ? styles.timelineDayIndicatorActive : ""}`}
                aria-hidden="true"
              >
                {d.day}
              </div>

              <div className={`${styles.itineraryCard} ${isOpen ? styles.itineraryCardOpen : ""}`}>
                <button
                  type="button"
                  className={styles.itineraryHeaderBtn}
                  onClick={() => toggleDay(d.day)}
                  aria-expanded={isOpen}
                  aria-controls={`itinerary-day-panel-${d.day}`}
                >
                  <div className={styles.itineraryHeaderMeta}>
                    <div className={styles.itineraryTopMetaRow}>
                      <span className={styles.dayBadge}>Day {d.day}</span>
                      {d.location && (
                        <span className={styles.itineraryLocationPill}>
                          <span aria-hidden="true">📍</span>
                          <span>{d.location}</span>
                        </span>
                      )}
                    </div>
                    <h3 className={styles.itineraryTitle}>{d.title}</h3>
                  </div>

                  <span
                    className={styles.itineraryToggleIcon}
                    style={{ transform: isOpen ? "rotate(180deg)" : "rotate(0deg)" }}
                    aria-hidden="true"
                  >
                    ▼
                  </span>
                </button>

                {isOpen && (
                  <div
                    id={`itinerary-day-panel-${d.day}`}
                    className={styles.itineraryExpandBody}
                  >
                    {d.image && (
                      <div className={styles.itineraryDayImgWrap}>
                        <img
                          src={d.image}
                          alt={`Day ${d.day}: ${d.title}`}
                          className={styles.itineraryDayImg}
                          loading="lazy"
                          onError={(e) => {
                            if (e.currentTarget.src !== PACKAGE_FALLBACK_IMAGE) {
                              e.currentTarget.src = PACKAGE_FALLBACK_IMAGE;
                            }
                          }}
                        />
                      </div>
                    )}

                    {d.description && (
                      <p className={styles.itineraryDesc}>{d.description}</p>
                    )}

                    {hasActivities && (
                      <div className={styles.itinerarySubBlock}>
                        <div className={styles.itinerarySubLabel}>Key Activities</div>
                        <ul className={styles.itineraryActivitiesList}>
                          {d.activities.map((act, idx) => (
                            <li key={idx} className={styles.itineraryActivityItem}>
                              <span className={styles.itineraryActivityBullet} aria-hidden="true">✦</span>
                              <span>{act}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {hasPlaces && (
                      <div className={styles.itinerarySubBlock}>
                        <div className={styles.itinerarySubLabel}>Places Visited</div>
                        <div className={styles.itineraryPlacesChips}>
                          {d.places_visited.map((placeName, idx) => (
                            <span key={idx} className={styles.itineraryPlaceChip}>
                              <span aria-hidden="true">📍</span>
                              <span>{placeName}</span>
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {hasMealsOrStay && (
                      <div className={styles.itineraryLogisticsRow}>
                        {d.meals && (
                          <div className={styles.itineraryLogisticItem}>
                            <span aria-hidden="true">🍽️</span>
                            <div>
                              <span className={styles.itineraryLogisticLabel}>Meals</span>
                              <span className={styles.itineraryLogisticVal}>{d.meals}</span>
                            </div>
                          </div>
                        )}
                        {d.accommodation && (
                          <div className={styles.itineraryLogisticItem}>
                            <span aria-hidden="true">🏨</span>
                            <div>
                              <span className={styles.itineraryLogisticLabel}>Accommodation</span>
                              <span className={styles.itineraryLogisticVal}>{d.accommodation}</span>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
