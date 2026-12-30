import styles from "../../pages/Packages/PackageDetail.module.css";

export default function PackageInclusionsSection({ inclusions = [], exclusions = [] }) {
  const hasInc = Array.isArray(inclusions) && inclusions.length > 0;
  const hasExc = Array.isArray(exclusions) && exclusions.length > 0;

  if (!hasInc && !hasExc) return null;

  return (
    <section className={styles.sectionCard} data-reveal aria-labelledby="inclusions-heading">
      <div className={styles.sectionHeader}>
        <div>
          <h2 id="inclusions-heading" className={styles.sectionTitle}>
            <span className={styles.sectionTitleIcon} aria-hidden="true">📋</span>
            <span>Inclusions &amp; Exclusions</span>
          </h2>
          <p className={styles.sectionSubtitle}>
            Clear breakdown of everything covered in your package and what remains optional.
          </p>
        </div>
      </div>

      <div className={styles.incExcGrid}>
        {hasInc && (
          <div className={styles.incBox}>
            <div className={styles.incExcCardHead}>
              <h3 className={styles.incTitle}>
                <span className={styles.incIconCircle} aria-hidden="true">✓</span>
                <span>What&apos;s Included</span>
              </h3>
              <span className={styles.incCountPill}>{inclusions.length}</span>
            </div>

            <ul className={styles.incExcList}>
              {inclusions.map((inc, idx) => (
                <li key={idx} className={styles.incItem}>
                  <span className={styles.incItemIcon} aria-hidden="true">✓</span>
                  <div className={styles.incExcContent}>
                    <div className={styles.incExcItemTitle}>{inc.title}</div>
                    {inc.description && (
                      <p className={styles.incExcItemDesc}>{inc.description}</p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}

        {hasExc && (
          <div className={styles.excBox}>
            <div className={styles.incExcCardHead}>
              <h3 className={styles.excTitle}>
                <span className={styles.excIconCircle} aria-hidden="true">✕</span>
                <span>What&apos;s Not Included</span>
              </h3>
              <span className={styles.excCountPill}>{exclusions.length}</span>
            </div>

            <ul className={styles.incExcList}>
              {exclusions.map((exc, idx) => (
                <li key={idx} className={styles.excItem}>
                  <span className={styles.excItemIcon} aria-hidden="true">✕</span>
                  <div className={styles.incExcContent}>
                    <div className={styles.incExcItemTitle}>{exc.title}</div>
                    {exc.description && (
                      <p className={styles.incExcItemDesc}>{exc.description}</p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
