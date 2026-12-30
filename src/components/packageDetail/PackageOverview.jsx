import styles from "../../pages/Packages/PackageDetail.module.css";

export default function PackageOverview({ pkg }) {
  const hasSummary = Boolean(pkg.summary?.trim());
  const hasDescription = Boolean(pkg.description?.trim() && pkg.description.trim() !== pkg.summary?.trim());
  const hasHighlights = Array.isArray(pkg.highlights) && pkg.highlights.length > 0;

  if (!hasSummary && !hasDescription && !hasHighlights) return null;

  return (
    <section className={styles.sectionCard} data-reveal aria-labelledby="overview-heading">
      <div className={styles.sectionHeader}>
        <h2 id="overview-heading" className={styles.sectionTitle}>
          <span className={styles.sectionTitleIcon} aria-hidden="true">✦</span>
          <span>Journey Overview</span>
        </h2>
      </div>

      {hasSummary && (
        <p className={styles.overviewLead}>{pkg.summary}</p>
      )}

      {hasDescription && (
        <div className={styles.overviewBody}>
          {pkg.description
            .split(/\n{2,}/)
            .filter(Boolean)
            .map((para, idx) => (
              <p key={idx} className={styles.overviewText}>
                {para}
              </p>
            ))}
        </div>
      )}

      {hasHighlights && (
        <div className={styles.subsectionBlock}>
          <h3 className={styles.subsectionTitle}>Curated Highlights</h3>
          <ul className={styles.highlightsList}>
            {pkg.highlights.map((h, i) => (
              <li key={i} className={styles.highlightItem}>
                <span className={styles.highlightBullet} aria-hidden="true">✦</span>
                <span>{h}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
