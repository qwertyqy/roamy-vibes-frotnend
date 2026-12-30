import { useInViewReveal } from "../../utils/animation";
import styles from "./AnimatedSection.module.css";

const VARIANT_CLASS = {
  light: styles.variantLight,
  sand: styles.variantSand,
  navy: styles.variantNavy,
};

const ANIMATION_CLASS = {
  up: styles.revealUp,
  scale: styles.revealScale,
  fade: styles.revealFade,
};

/**
 * Reusable animated section container with standardized layout spacing,
 * light/sand/navy surface variants, and reduced-motion-safe reveal transitions.
 */
export default function AnimatedSection({
  id,
  variant = "light",
  animation = "up",
  centered = false,
  eyebrow,
  title,
  subtitle,
  children,
  className = "",
}) {
  const { ref, visible } = useInViewReveal(0.12);
  const surfaceCls = VARIANT_CLASS[variant] || styles.variantLight;
  const animCls = ANIMATION_CLASS[animation] || styles.revealUp;

  return (
    <section id={id} ref={ref} className={`${styles.section} ${surfaceCls} ${className}`}>
      <div className={`${styles.container} ${animCls} ${visible ? styles.visible : ""}`}>
        {(eyebrow || title || subtitle) && (
          <header className={`${styles.header} ${centered ? styles.headerCentered : ""}`}>
            {eyebrow && <span className={styles.eyebrow}>{eyebrow}</span>}
            {title && <h2 className={styles.title}>{title}</h2>}
            {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
          </header>
        )}
        {children}
      </div>
    </section>
  );
}
