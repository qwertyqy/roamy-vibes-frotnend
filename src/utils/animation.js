import { useEffect, useRef, useState } from "react";

/**
 * Check whether the user prefers reduced motion.
 */
export function getPrefersReducedMotion() {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Subscribe reactively to OS/browser prefers-reduced-motion changes.
 */
export function useReducedMotion() {
  const [reduced, setReduced] = useState(getPrefersReducedMotion);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return undefined;
    }
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = (e) => setReduced(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  return reduced;
}

/**
 * Detect hardware & WebGL suitability before initializing 3D canvases.
 */
export function canRender3DScene() {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return false;
  }
  if (getPrefersReducedMotion()) {
    return false;
  }
  const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  if (conn?.saveData) {
    return false;
  }
  if (typeof navigator.deviceMemory === "number" && navigator.deviceMemory <= 1) {
    return false;
  }
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext("webgl2") || canvas.getContext("webgl") || canvas.getContext("experimental-webgl"))
    );
  } catch {
    return false;
  }
}

/**
 * Smoothly scroll to a landing-page section ID while accounting for fixed header height.
 */
export function scrollToSection(sectionId, headerOffset = 80) {
  if (typeof document === "undefined") return;
  const el = document.getElementById(sectionId);
  if (!el) return;

  const top = el.getBoundingClientRect().top + window.scrollY - headerOffset;
  window.scrollTo({
    top: Math.max(0, top),
    behavior: getPrefersReducedMotion() ? "auto" : "smooth",
  });
}

/**
 * Track the currently visible section ID for navbar highlighting.
 */
export function useScrollSpy(sectionIds, offsetPx = 120) {
  const [activeId, setActiveId] = useState(sectionIds[0] || "home");

  useEffect(() => {
    if (typeof window === "undefined" || !sectionIds?.length) return undefined;

    let rafId = null;
    const updateActive = () => {
      rafId = null;
      const scrollMarker = window.scrollY + offsetPx;
      let current = sectionIds[0];

      for (const id of sectionIds) {
        const node = document.getElementById(id);
        if (node && node.offsetTop <= scrollMarker) {
          current = id;
        }
      }
      setActiveId((prev) => (prev === current ? prev : current));
    };

    const onScroll = () => {
      if (rafId == null) {
        rafId = window.requestAnimationFrame(updateActive);
      }
    };

    updateActive();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });

    return () => {
      if (rafId != null) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [sectionIds, offsetPx]);

  return activeId;
}

/**
 * Observe when a section enters the viewport to trigger reveal transitions once.
 */
export function useInViewReveal(threshold = 0.14) {
  const ref = useRef(null);
  const reducedMotion = useReducedMotion();
  const [visible, setVisible] = useState(() => reducedMotion);

  useEffect(() => {
    if (reducedMotion) {
      setVisible(true);
      return undefined;
    }
    const node = ref.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold, rootMargin: "0px 0px -40px 0px" }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [threshold, reducedMotion]);

  return { ref, visible };
}
