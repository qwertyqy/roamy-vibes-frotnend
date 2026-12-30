import React from "react";
import styles from "./AdminCommon.module.css";

export default function ComingSoonAdminPage({ title, description }) {
  return (
    <div className={styles.wrap}>
      <div className={styles.header}>
        <div className={styles.titleArea}>
          <h1>{title}</h1>
          <p className={styles.subtitle}>{description}</p>
        </div>
      </div>
      <div className={styles.card} style={{ textAlign: "center", padding: "64px 24px" }}>
        <div style={{ fontSize: "2.5rem", marginBottom: 12 }}>🚀</div>
        <h2 style={{ margin: "0 0 8px", color: "#1e293b" }}>Coming Soon</h2>
        <p style={{ margin: "0 auto", maxWidth: 440, color: "#64748b", fontSize: "0.95rem" }}>
          This section is part of the Group Tours roadmap and will become fully functional in the upcoming phase.
        </p>
      </div>
    </div>
  );
}
