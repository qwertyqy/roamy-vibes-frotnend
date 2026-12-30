import styles from "../../pages/Packages/PackageDetail.module.css";

export default function PackageQuickFacts({
  pkg,
  categoryTitle,
  departuresCount = 0,
}) {
  const nights = pkg.duration_nights || Math.max(1, (pkg.duration_days || 1) - 1);
  const destinationsCovered = [
    pkg.destination?.name,
    pkg.region?.name && pkg.region.name !== pkg.destination?.name ? pkg.region.name : null,
  ]
    .filter(Boolean)
    .join(" · ");

  const facts = [
    {
      icon: "⏱️",
      label: "Duration",
      value: `${pkg.duration_days} Days / ${nights} Nights`,
    },
    {
      icon: "📍",
      label: "Destinations Covered",
      value: destinationsCovered || "Curated Route",
    },
    {
      icon: "🏷️",
      label: "Travel Category",
      value: categoryTitle,
    },
    {
      icon: "🛡️",
      label: "Departure Type",
      value: departuresCount > 0 ? "Fixed & Custom" : "Private / Custom",
    },
  ];

  return (
    <section className={styles.quickFactsGrid} aria-label="Package Quick Facts">
      {facts.map((fact) => (
        <div key={fact.label} className={styles.factCard}>
          <div className={styles.factIconCircle} aria-hidden="true">
            {fact.icon}
          </div>
          <div className={styles.factTextWrap}>
            <div className={styles.factLabel}>{fact.label}</div>
            <div className={styles.factValue}>{fact.value}</div>
          </div>
        </div>
      ))}
    </section>
  );
}
