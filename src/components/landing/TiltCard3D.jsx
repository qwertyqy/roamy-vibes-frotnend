import { useRef, useState } from "react";
import { useReducedMotion } from "../../utils/animation";
import styles from "./TiltCard3D.module.css";

/**
 * Lightweight GPU-accelerated perspective tilt wrapper for desktop hover polish.
 * Automatically inert on coarse touch pointers and prefers-reduced-motion.
 */
export default function TiltCard3D({ children, className = "", maxTilt = 5.5 }) {
  const cardRef = useRef(null);
  const reducedMotion = useReducedMotion();
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50 });

  const handleMove = (e) => {
    if (reducedMotion || !cardRef.current) return;
    if (window.matchMedia && !window.matchMedia("(hover: hover)").matches) return;

    const rect = cardRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;

    const ry = (px - 0.5) * (maxTilt * 2);
    const rx = (0.5 - py) * (maxTilt * 2);
    setTilt({ rx, ry, gx: px * 100, gy: py * 100 });
  };

  const resetTilt = () => setTilt({ rx: 0, ry: 0, gx: 50, gy: 50 });

  return (
    <div
      ref={cardRef}
      className={`${styles.tiltCard} ${className}`}
      onMouseMove={handleMove}
      onMouseLeave={resetTilt}
      style={
        reducedMotion
          ? undefined
          : {
              transform: `perspective(960px) rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg)`,
            }
      }
    >
      <div
        className={styles.glare}
        aria-hidden="true"
        style={{
          background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(28, 194, 212, 0.16), transparent 62%)`,
        }}
      />
      {children}
    </div>
  );
}
