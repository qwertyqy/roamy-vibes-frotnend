import { useNavigate } from "react-router-dom";
import AnimatedSection from "../../../components/landing/AnimatedSection";
import TiltCard3D from "../../../components/landing/TiltCard3D";
import useAuth from "../../../hooks/useAuth";
import { PACKAGE_FALLBACK_IMAGE, resolveImageUrl } from "../../../utils/helper";
import { saveReturnScrollForLogin } from "../../../utils/scrollRestore";
import styles from "../LandingPageFoundation.module.css";

export default function GroupToursSection({ upcomingGroupTours = [] }) {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  const goProtected = (path) => {
    if (isAuthenticated) navigate(path);
    else {
      saveReturnScrollForLogin();
      navigate("/login", { state: { from: path } });
    }
  };

  return (
    <AnimatedSection
      id="group-tours"
      variant="navy"
      animation="up"
      eyebrow="Scheduled Group Journeys"
      title="Upcoming Group Tours Showcase"
      subtitle="Preview upcoming departure dates, host cities, and tour availability. Sign in or register to view private pricing and book seats."
    >
      <div className={styles.gtRouteSpine} aria-hidden="true">
        <div className={`${styles.gtRouteLine} rv-gt-route-line`} />
      </div>

      {upcomingGroupTours.length > 0 ? (
        <div className={styles.tripleGrid}>
          {upcomingGroupTours.slice(0, 6).map((dep) => {
            const imgUrl = resolveImageUrl(dep.cover_image) || PACKAGE_FALLBACK_IMAGE;
            const statusColor =
              dep.status_label === "Few Seats Left" ? "var(--rv-coral)" : "var(--rv-teal)";

            return (
              <TiltCard3D key={dep.departure_id} className="rv-tour-stagger" maxTilt={4}>
                <article className={styles.navyCard} style={{ height: "100%" }}>
                  <div className={styles.gtThumbWrap}>
                    <img
                      src={imgUrl}
                      alt={dep.package_title}
                      className={styles.gtThumbImg}
                      loading="lazy"
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = PACKAGE_FALLBACK_IMAGE;
                      }}
                    />
                    <span className={styles.gtFloatCity}>{dep.departure_city}</span>
                  </div>

                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 10 }}>
                    <span className={styles.accentBadgeTeal} style={{ marginBottom: 0, color: statusColor }}>
                      <span className={styles.statusPulseDot} aria-hidden="true" />
                      {dep.status_label}
                    </span>
                    <span style={{ fontSize: "0.78rem", color: "var(--rv-gold-soft)", fontWeight: 600 }}>
                      {dep.duration_days} Days
                    </span>
                  </div>

                  <h3 className={styles.cardTitle}>{dep.package_title}</h3>
                  <p className={styles.cardText}>
                    Starts <strong>{dep.start_date}</strong>
                    {dep.destination_name ? ` • ${dep.destination_name}` : ""}
                    {dep.tour_leader_name ? ` • Led by ${dep.tour_leader_name}` : ""}
                  </p>

                  {dep.tags?.length > 0 && (
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 14 }}>
                      {dep.tags.map((t) => (
                        <span
                          key={t}
                          style={{
                            fontSize: "0.72rem",
                            padding: "3px 9px",
                            borderRadius: 9999,
                            background: "var(--rv-bg-pill-subtle)",
                            color: "var(--rv-text-secondary)",
                          }}
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className={styles.pkgActionsRow}>
                    <button
                      type="button"
                      className={styles.routeLink}
                      style={{ marginTop: 0 }}
                      onClick={() => goProtected(`/group-tours/${dep.departure_id}`)}
                    >
                      View Details &rarr;
                    </button>
                    <button
                      type="button"
                      className={styles.pkgActionBtn}
                      onClick={() => goProtected(`/group-tours/${dep.departure_id}`)}
                    >
                      Book Now
                    </button>
                  </div>
                </article>
              </TiltCard3D>
            );
          })}
        </div>
      ) : (
        <div className={styles.navyCard}>
          <h3 className={styles.cardTitle}>Upcoming Scheduled Departures</h3>
          <p className={styles.cardText}>
            Explore upcoming community group departures or connect with our team for private group planning.
          </p>
          <button
            type="button"
            className={styles.routeLink}
            onClick={() => goProtected("/group-tours")}
          >
            Sign In to Open Group Tours &rarr;
          </button>
        </div>
      )}
    </AnimatedSection>
  );
}
