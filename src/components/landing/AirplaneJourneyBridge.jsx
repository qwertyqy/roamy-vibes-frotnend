import { useEffect, useId, useRef } from "react";
import gsap from "gsap";
import { MotionPathPlugin } from "gsap/MotionPathPlugin";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useReducedMotion } from "../../utils/animation";
import styles from "./AirplaneJourneyBridge.module.css";

gsap.registerPlugin(MotionPathPlugin, ScrollTrigger);

const VARIANT_CLASSES = {
  lightToSand: styles.variantLightToSand,
  sandToNavy: styles.variantSandToNavy,
  navyToLight: styles.variantNavyToLight,
};

/**
 * Scroll-linked cinematic airplane & cloud corridor transition between sections.
 * Purely decorative (pointer-events: none) so text and CTAs remain never blocked.
 */
export default function AirplaneJourneyBridge({
  variant = "lightToSand",
  label = "Next Chapter",
  reverse = false,
}) {
  const uid = useId().replace(/:/g, "");
  const pathId = `rv-flight-path-${uid}`;
  const hostRef = useRef(null);
  const planeRef = useRef(null);
  const trailRef = useRef(null);
  const leftCloudRef = useRef(null);
  const rightCloudRef = useRef(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (reducedMotion || !hostRef.current || !planeRef.current || !trailRef.current) {
      return undefined;
    }

    const ctx = gsap.context(() => {
      const pathEl = document.getElementById(pathId);
      if (!pathEl) return;

      const totalLen = pathEl.getTotalLength();
      gsap.set(trailRef.current, {
        strokeDasharray: totalLen,
        strokeDashoffset: totalLen,
      });

      gsap.set(planeRef.current, { opacity: 0 });

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: hostRef.current,
          start: "top 92%",
          end: "bottom 15%",
          scrub: 0.75,
        },
      });

      tl.to(
        planeRef.current,
        {
          opacity: 1,
          duration: 0.12,
        },
        0
      )
        .to(
          planeRef.current,
          {
            motionPath: {
              path: `#${pathId}`,
              align: `#${pathId}`,
              alignOrigin: [0.5, 0.5],
              autoRotate: true,
              start: reverse ? 1 : 0,
              end: reverse ? 0 : 1,
            },
            ease: "none",
            duration: 0.85,
          },
          0
        )
        .to(
          trailRef.current,
          {
            strokeDashoffset: 0,
            ease: "none",
            duration: 0.85,
          },
          0
        )
        .to(
          planeRef.current,
          {
            opacity: 0,
            duration: 0.15,
          },
          0.85
        );

      if (leftCloudRef.current && rightCloudRef.current) {
        gsap.fromTo(
          leftCloudRef.current,
          { xPercent: -12, opacity: 0.25 },
          {
            xPercent: 18,
            opacity: 0.65,
            ease: "none",
            scrollTrigger: {
              trigger: hostRef.current,
              start: "top 95%",
              end: "bottom 10%",
              scrub: 1,
            },
          }
        );
        gsap.fromTo(
          rightCloudRef.current,
          { xPercent: 12, opacity: 0.25 },
          {
            xPercent: -18,
            opacity: 0.65,
            ease: "none",
            scrollTrigger: {
              trigger: hostRef.current,
              start: "top 95%",
              end: "bottom 10%",
              scrub: 1,
            },
          }
        );
      }
    }, hostRef);

    return () => ctx.revert();
  }, [pathId, reverse, reducedMotion]);

  const dAttr = reverse
    ? "M 1160 88 Q 600 18 40 88"
    : "M 40 88 Q 600 18 1160 88";

  return (
    <div
      ref={hostRef}
      className={`${styles.bridge} ${VARIANT_CLASSES[variant] || styles.variantLightToSand}`}
      aria-hidden="true"
    >
      <div ref={leftCloudRef} className={styles.cloudBandLeft} />
      <div ref={rightCloudRef} className={styles.cloudBandRight} />

      <svg className={styles.routeSvg} viewBox="0 0 1200 110" preserveAspectRatio="none">
        <defs>
          <linearGradient id={`grad-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#0E9EAD" stopOpacity="0.25" />
            <stop offset="50%" stopColor="#D9B56D" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#1CC2D4" stopOpacity="0.25" />
          </linearGradient>
        </defs>

        {/* Faint base trajectory */}
        <path
          id={pathId}
          d={dAttr}
          fill="none"
          stroke="rgba(14, 158, 173, 0.2)"
          strokeWidth="1.5"
          strokeDasharray="6 7"
        />

        {/* Progressive illuminated route trail */}
        <path
          ref={trailRef}
          d={dAttr}
          fill="none"
          stroke={`url(#grad-${uid})`}
          strokeWidth="2.6"
          strokeLinecap="round"
        />

        {/* Sleek vector airplane aligned cleanly along MotionPath */}
        {!reducedMotion && (
          <g ref={planeRef}>
            <circle cx="0" cy="0" r="14" fill="rgba(28, 194, 212, 0.22)" />
            <path
              d="M 12 0 L -8 -7 L -4 0 L -8 7 Z"
              fill="#FFFFFF"
              stroke="#0E9EAD"
              strokeWidth="1.2"
            />
          </g>
        )}
      </svg>

      <div className={styles.chapterPill}>
        <span className={styles.dot} />
        <span>{label}</span>
      </div>
    </div>
  );
}
