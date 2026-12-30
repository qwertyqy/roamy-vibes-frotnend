import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useReducedMotion } from "../../utils/animation";
import styles from "./CloudAtmosphereBand.module.css";

gsap.registerPlugin(ScrollTrigger);

/**
 * Soft atmospheric cloud/mist transition band with depth parallax.
 */
export default function CloudAtmosphereBand({ fromColor = "var(--rv-navy-deep)", toColor = "var(--rv-bg-page)" }) {
  const wrapRef = useRef(null);
  const mistRef = useRef(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (reducedMotion || !wrapRef.current || !mistRef.current) return undefined;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        mistRef.current,
        { yPercent: 22, opacity: 0.72 },
        {
          yPercent: -22,
          opacity: 0.28,
          ease: "none",
          scrollTrigger: {
            trigger: wrapRef.current,
            start: "top 95%",
            end: "bottom 10%",
            scrub: 0.8,
          },
        }
      );
    }, wrapRef);
    return () => ctx.revert();
  }, [reducedMotion]);

  return (
    <div
      ref={wrapRef}
      className={styles.mistWrap}
      style={{ background: `linear-gradient(180deg, ${fromColor} 0%, ${toColor} 100%)` }}
      aria-hidden="true"
    >
      <div ref={mistRef} className={styles.mistLayer} />
    </div>
  );
}
