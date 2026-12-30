import styles from "../../pages/Packages/PackageDetail.module.css";

export default function CategoryInsightsSection({ sections = [] }) {
  if (!Array.isArray(sections) || sections.length === 0) return null;

  return (
    <div className={styles.categorySectionsStack}>
      {sections.map((section) => {
        const idealCard = section.cards.find((c) => /ideal for/i.test(c.label));
        const gridCards = section.cards.filter((c) => c !== idealCard).slice(0, 3);
        const idealPills = idealCard
          ? String(idealCard.value)
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean)
          : [];

        return (
          <section
            key={section.id}
            id={section.id}
            className={`${styles.compactCategoryStrip} ${styles.categoryInsightCard}`}
            aria-labelledby={`${section.id}-heading`}
          >
            <div className={styles.compactCategoryHeader}>
              <div className={styles.compactCategoryTitleGroup}>
                <span className={styles.compactCategoryIcon} aria-hidden="true">
                  {section.icon}
                </span>
                <h2 id={`${section.id}-heading`} className={styles.compactCategoryTitle}>
                  {section.title}
                </h2>
              </div>
              <span className={styles.categoryPillTag}>{section.categoryLabel}</span>
            </div>

            {gridCards.length > 0 && (
              <div className={styles.compactCategoryGrid}>
                {gridCards.map((card, idx) => (
                  <div key={`${section.id}-${idx}`} className={styles.compactCategoryCell}>
                    <div className={styles.categoryFactLabel}>{card.label}</div>
                    <div className={styles.compactCategoryValue}>{card.value}</div>
                  </div>
                ))}
              </div>
            )}

            {idealPills.length > 0 && (
              <div className={styles.idealForRow}>
                <span className={styles.idealForLabel}>Ideal For:</span>
                <div className={styles.idealForPills}>
                  {idealPills.map((pill) => (
                    <span key={pill} className={styles.idealForPill}>
                      {pill}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
