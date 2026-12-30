import { useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import CinemaHeroStage from "../../components/landing/CinemaHeroStage";
import LandingFooter from "../../components/landing/LandingFooter";
import LandingHeader from "../../components/landing/LandingHeader";
import { getPublicLandingData } from "../../services/landing.service";
import { scrollToSection, useReducedMotion } from "../../utils/animation";
import { consumeReturnScrollFromLogin } from "../../utils/scrollRestore";
import CompanyAndCtaSection from "./sections/CompanyAndCtaSection";
import DestinationsSection from "./sections/DestinationsSection";
import GroupToursSection from "./sections/GroupToursSection";
import PackagesAndAiSection from "./sections/PackagesAndAiSection";
import "./landingTokens.css";
import styles from "./LandingPageFoundation.module.css";

gsap.registerPlugin(ScrollTrigger);

/**
 * Public Landing Page (`/`) — strictly separate from `/home`, `/portal`, and `/admin`.
 * Orchestrates a cohesive cinematic travel journey using ScrollTrigger, MotionPathPlugin,
 * layered cloud transitions, and sanitized live catalog previews (`/api/v1/landing/public`).
 */
export default function LandingPageFoundation() {
  const reducedMotion = useReducedMotion();
  const rootRef = useRef(null);
  const metricsRef = useRef(null);

  const [landingData, setLandingData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [regionFilter, setRegionFilter] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [carouselIdx, setCarouselIdx] = useState(0);
  const [selectedDest, setSelectedDest] = useState(null);
  const [enquiryDestHint, setEnquiryDestHint] = useState("");

  useEffect(() => {
    const prevTitle = document.title;
    document.title = "Roamy Vibes | AI-Powered Tours & Travels";
    return () => {
      document.title = prevTitle;
    };
  }, []);

  useEffect(() => {
    let active = true;
    getPublicLandingData()
      .then((res) => {
        if (!active) return;
        setLandingData(res);
        if (res?.destinations?.length) {
          setSelectedDest(res.destinations[0]);
        }
      })
      .catch(() => {
        if (active) setLoadError("Unable to load live preview catalog right now.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filteredDestinations = useMemo(() => {
    const list = landingData?.destinations || [];
    const term = searchTerm.trim().toLowerCase();
    return list.filter((d) => {
      const matchKind = regionFilter === "all" || d.kind === regionFilter;
      const matchSearch =
        !term ||
        d.name.toLowerCase().includes(term) ||
        (d.description || "").toLowerCase().includes(term);
      return matchKind && matchSearch;
    });
  }, [landingData, regionFilter, searchTerm]);

  useEffect(() => {
    setCarouselIdx(0);
  }, [regionFilter, searchTerm]);

  // Restore exact scroll position when returning from Login ("Back to Home")
  useEffect(() => {
    if (loading) return undefined;
    const savedY = consumeReturnScrollFromLogin();
    if (savedY === null) return undefined;

    let timerId;
    const rafId = requestAnimationFrame(() => {
      window.scrollTo({ top: savedY, behavior: "instant" });
      timerId = setTimeout(() => {
        window.scrollTo({ top: savedY, behavior: "instant" });
      }, 140);
    });
    return () => {
      cancelAnimationFrame(rafId);
      if (timerId) clearTimeout(timerId);
    };
  }, [loading]);

  // ScrollTrigger staggered choreography, Group Tour route line & verified DB metric counters
  useEffect(() => {
    if (reducedMotion || loading || !rootRef.current) return undefined;

    const ctx = gsap.context(() => {
      gsap.utils.toArray(".rv-pkg-stagger, .rv-tour-stagger, .rv-pillar-stagger").forEach((el, idx) => {
        gsap.from(el, {
          y: 26,
          opacity: 0,
          duration: 0.6,
          delay: (idx % 3) * 0.08,
          ease: "power2.out",
          scrollTrigger: {
            trigger: el,
            start: "top 90%",
            once: true,
          },
        });
      });

      gsap.utils.toArray(".rv-gt-route-line").forEach((lineEl) => {
        gsap.fromTo(
          lineEl,
          { scaleX: 0 },
          {
            scaleX: 1,
            duration: 1.0,
            ease: "power2.out",
            scrollTrigger: {
              trigger: lineEl,
              start: "top 90%",
              once: true,
            },
          }
        );
      });

      if (metricsRef.current) {
        const tiles = metricsRef.current.querySelectorAll(".rv-metric-tile");
        gsap.from(tiles, {
          y: 20,
          opacity: 0,
          duration: 0.55,
          stagger: 0.12,
          ease: "power2.out",
          scrollTrigger: {
            trigger: metricsRef.current,
            start: "top 88%",
            once: true,
          },
        });

        metricsRef.current.querySelectorAll(".rv-count-up").forEach((numEl) => {
          const targetVal = parseInt(numEl.getAttribute("data-target") || "0", 10);
          if (!Number.isFinite(targetVal) || targetVal <= 0) return;
          const counter = { val: 0 };
          gsap.to(counter, {
            val: targetVal,
            duration: 1.25,
            ease: "power2.out",
            scrollTrigger: {
              trigger: metricsRef.current,
              start: "top 88%",
              once: true,
            },
            onUpdate: () => {
              numEl.textContent = String(Math.round(counter.val));
            },
          });
        });
      }
    }, rootRef);

    const refreshTriggers = () => ScrollTrigger.refresh();
    const rafId = window.requestAnimationFrame(refreshTriggers);
    window.addEventListener("load", refreshTriggers, { once: true });

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("load", refreshTriggers);
      ctx.revert();
    };
  }, [landingData, loading, reducedMotion]);

  const handleSelectDestination = (dest) => {
    setSelectedDest(dest);
    const idx = filteredDestinations.findIndex((d) => d.slug === dest.slug);
    if (idx >= 0) setCarouselIdx(idx);
  };

  const metrics = landingData?.metrics || {
    published_destinations_count: 0,
    published_packages_count: 0,
    upcoming_group_tours_count: 0,
  };

  return (
    <div ref={rootRef} className="rvLandingRoot">
      <LandingHeader />

      <main>
        {/* 1. CINEMATIC STICKY SCROLL STORY STAGE */}
        <CinemaHeroStage
          destinations={landingData?.destinations || []}
          metrics={metrics}
          onSelectDestination={(dest) => {
            handleSelectDestination(dest);
            scrollToSection("destinations", 78);
          }}
          onExploreDestinations={() => scrollToSection("destinations", 78)}
          onExploreAi={() => scrollToSection("ai-travel-guide", 88)}
        />

        {/* 2 & 3. DESTINATION DISCOVERY + 3D COVERFLOW CAROUSEL */}
        <DestinationsSection
          loading={loading}
          loadError={loadError}
          regionFilter={regionFilter}
          onRegionChange={setRegionFilter}
          searchTerm={searchTerm}
          onSearchChange={setSearchTerm}
          destinations={filteredDestinations}
          carouselIdx={carouselIdx}
          onCarouselChange={setCarouselIdx}
          selectedDest={selectedDest}
          onSelectDest={handleSelectDestination}
        />

        {/* 4, 6 & 7. PACKAGES PREVIEW + AI GUIDE + AI VOICE CONCIERGE */}
        <PackagesAndAiSection
          loading={loading}
          categories={landingData?.categories || []}
          featuredPackages={landingData?.featured_packages || []}
          onSelectDestinationName={setEnquiryDestHint}
        />

        {/* 5. UPCOMING GROUP TOURS PREVIEW */}
        <GroupToursSection upcomingGroupTours={landingData?.upcoming_group_tours || []} />

        {/* 8, 9 & 10. COMPANY STORYTELLING & FINAL CTA */}
        <CompanyAndCtaSection
          metrics={metrics}
          metricsRef={metricsRef}
          storyImage={landingData?.featured_packages?.[0]?.cover_image || ""}
          prefilledDestination={enquiryDestHint || selectedDest?.name || ""}
        />
      </main>

      <LandingFooter />
    </div>
  );
}
