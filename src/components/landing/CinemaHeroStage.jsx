import { useEffect, useMemo, useRef } from "react";
import gsap from "gsap";
import styles from "./CinemaHeroStage.module.css";

const SCENE_ASSETS = {
  sky: "/images/landing/sky.png",
  backFour: "/images/landing/backFour.png",
  bazaar: "/images/landing/bazaar.png",
  splitLeft: "/images/landing/splitLeft.png",
  splitRight: "/images/landing/splitRight.png",
  bridge: "/images/landing/bridge.png",
  frameTwo: "/images/landing/frameTwo.png",
  pins: [
    "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260730_230438_d526b8b6-8a2e-4e3b-9993-3908acae03a7.png",
    "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260730_230442_140bc25b-b165-4249-904a-f708bff6970e.png",
    "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260730_230448_825949c9-ccdb-4857-b4a6-e349eccc9010.png",
  ],
};

const FALLBACK_CARDS = [
  {
    id: "maldives",
    slug: "maldives",
    name: "Maldives",
    kind: "international",
    description: "Crystal atolls, overwater villas, and unhurried tropical horizons.",
  },
  {
    id: "varanasi",
    slug: "varanasi",
    name: "Varanasi",
    kind: "domestic",
    description: "Timeless stone ghats, evening aarti glow, and spiritual heritage.",
  },
  {
    id: "bali-indonesia",
    slug: "bali-indonesia",
    name: "Bali (Indonesia)",
    kind: "international",
    description: "Emerald terraces, coastal cliff temples, and serene island retreats.",
  },
  {
    id: "jaipur-udaipur",
    slug: "jaipur-udaipur",
    name: "Jaipur & Udaipur",
    kind: "domestic",
    description: "Sandstone palaces, tranquil lakes, and curated royal journeys.",
  },
  {
    id: "dubai-uae",
    slug: "dubai-uae",
    name: "Dubai (UAE)",
    kind: "international",
    description: "Architectural skylines, golden desert dunes, and coastal luxury.",
  },
];

const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));

const smoothstep = (e0, e1, v) => {
  const x = clamp((v - e0) / (e1 - e0));
  return x * x * (3 - 2 * x);
};

const lerp = (a, b, t) => a + (b - a) * t;

const segmentInOut = (s, a, b, c, d) => {
  const enter = smoothstep(a, b, s);
  const exit = smoothstep(c, d, s);
  return { enter, exit, active: enter * (1 - exit) };
};

export default function CinemaHeroStage({
  destinations = [],
  metrics = {},
  onSelectDestination,
  onExploreDestinations,
  onExploreAi,
}) {
  const sectionRef = useRef(null);
  const trackRef = useRef(null);
  const controlsRef = useRef(null);

  const sliderCardsData = useMemo(() => {
    const source = destinations.length > 0 ? destinations.slice(0, 6) : FALLBACK_CARDS;
    return source.map((d, i) => ({
      ...d,
      kicker: d.kind === "international" ? "International" : "India Escape",
      pin: SCENE_ASSETS.pins[i % SCENE_ASSETS.pins.length],
    }));
  }, [destinations]);

  // Build 3 identical sets for seamless infinite circular carousel
  const clonedCards = useMemo(() => {
    const out = [];
    for (let setIndex = 0; setIndex < 3; setIndex += 1) {
      sliderCardsData.forEach((card, cardIndex) => {
        out.push({
          ...card,
          sightIndex: setIndex * sliderCardsData.length + cardIndex,
        });
      });
    }
    return out;
  }, [sliderCardsData]);

  // Ref holds live callback without tearing down scroll animation loop on render
  const selectDestRef = useRef(onSelectDestination);
  selectDestRef.current = onSelectDestination;

  useEffect(() => {
    const section = sectionRef.current;
    const track = trackRef.current;
    const controls = controlsRef.current;
    if (!section || !track || !controls) return undefined;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const originalCount = sliderCardsData.length;

    let targetMouseX = 0;
    let targetMouseY = 0;
    let mouseX = 0;
    let mouseY = 0;
    let targetScroll = 0;
    let smoothScroll = 0;
    let initialized = false;
    let rafPending = false;
    let rafId = 0;
    let activeSight = originalCount;

    const getCardElements = () => Array.from(track.querySelectorAll(`[data-sight-index]`));

    const updateSightSlider = () => {
      const cards = getCardElements();
      if (!cards.length) return;
      const cardWidth = cards[0].offsetWidth;
      const gap = parseFloat(window.getComputedStyle(track).columnGap || "0");
      section.style.setProperty("--sights-shift", `${-(cardWidth + gap) * activeSight}px`);
      cards.forEach((el) => {
        const idx = Number(el.dataset.sightIndex);
        el.classList.toggle(styles.isActive, idx === activeSight);
      });
    };

    const jumpSightSlider = (nextIdx) => {
      track.classList.add(styles.isJumping);
      activeSight = nextIdx;
      updateSightSlider();
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          track.classList.remove(styles.isJumping);
        });
      });
    };

    const normalizeSightSlider = () => {
      if (activeSight >= originalCount * 2) {
        jumpSightSlider(activeSight - originalCount);
      } else if (activeSight < originalCount) {
        jumpSightSlider(activeSight + originalCount);
      }
    };

    const moveSightSlider = (dir) => {
      activeSight += dir;
      updateSightSlider();
    };

    const handleCardActivate = (e) => {
      const cardEl = e.target.closest("[data-sight-index]");
      if (!cardEl) return;
      const parsed = Number(cardEl.dataset.sightIndex);
      if (Number.isFinite(parsed)) {
        activeSight = parsed;
        updateSightSlider();
        const destObj = sliderCardsData[parsed % originalCount];
        if (destObj) selectDestRef.current?.(destObj);
      }
    };

    const handleCardKeyDown = (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      const cardEl = e.target.closest("[data-sight-index]");
      if (!cardEl) return;
      e.preventDefault();
      handleCardActivate(e);
    };

    const getScrollDistance = () => {
      const maxDist = Math.max(1, section.offsetHeight - window.innerHeight);
      return clamp(-section.getBoundingClientRect().top, 0, maxDist);
    };

    const update = () => {
      rafPending = false;
      targetScroll = getScrollDistance();

      if (!initialized || reduceMotion.matches) {
        smoothScroll = targetScroll;
        initialized = true;
      } else {
        smoothScroll = lerp(smoothScroll, targetScroll, 0.14);
      }
      if (Math.abs(smoothScroll - targetScroll) < 0.08) {
        smoothScroll = targetScroll;
      }

      if (reduceMotion.matches) {
        mouseX = 0;
        mouseY = 0;
      } else {
        mouseX = lerp(mouseX, targetMouseX, 0.12);
        mouseY = lerp(mouseY, targetMouseY, 0.12);
      }

      const frame2 = segmentInOut(smoothScroll, 560, 900, 1300, 1620);
      const frame3 = segmentInOut(smoothScroll, 1760, 2140, 2540, 2700);
      const progress = clamp(smoothScroll / 2700);
      const introExit = smoothstep(90, 650, smoothScroll);
      const sightsEnterRaw = smoothstep(2760, 3560, smoothScroll);
      const sightsEnter = Math.pow(sightsEnterRaw, 1.55);
      const sightsControlsEnter = smoothstep(3360, 3660, smoothScroll);
      const blurActive = clamp(frame2.active + frame3.active);
      const frame2Opacity = frame2.active * (1 - frame3.enter);
      const splitDrift = Math.pow(frame2.enter, 1.5);
      const panel2Opacity = frame2.active * (1 - frame2.exit);
      const panel3Opacity = frame3.active * (1 - frame3.exit);
      const backScale = 0.76 + progress * 0.2 + frame2.enter * 0.18 + frame3.enter * 0.16;
      const sharedHeroY = progress * -74;
      const sharedHeroScale = progress * 0.23;
      const sightsScreenTop = Math.min(220, Math.max(112, window.innerHeight * 0.19)) - 50;
      const sightsParentTop = window.innerHeight - (window.innerHeight - sightsScreenTop) / backScale;

      const s = section.style;
      s.setProperty("--mx", (reduceMotion.matches ? 0 : mouseX).toFixed(4));
      s.setProperty("--my", (reduceMotion.matches ? 0 : mouseY).toFixed(4));

      s.setProperty("--back-opacity", String(1 - frame2.active * 0.06));
      s.setProperty("--back-x", `${mouseX * -12}px`);
      s.setProperty("--back-y", `${mouseY * -4}px`);
      s.setProperty("--back-scale", String(backScale));
      s.setProperty("--four-y", `${10 + progress * 10}vh`);
      s.setProperty("--four-scale", String(0.78 + progress * 0.16));
      s.setProperty("--bazaar-y", `${20 - progress * 8}vh`);
      s.setProperty("--blur-px", `${blurActive * 14}px`);
      s.setProperty("--back-brightness", String(1 - blurActive * 0.255));
      s.setProperty("--bazaar-blur-px", `${frame2.active * 14}px`);
      s.setProperty("--bazaar-brightness", String(1 - frame2.active * 0.255 - frame3.active * 0.06));
      s.setProperty("--bazaar-saturation", String(1 + frame3.active * 0.18));
      s.setProperty("--shade-opacity", "1");
      s.setProperty("--shade-z", frame2.active > 0.02 ? "2" : "0");
      s.setProperty("--shade-top-alpha", String(blurActive * 0.465));
      s.setProperty("--shade-mid-alpha", String(blurActive * 0.42));
      s.setProperty("--shade-bottom-alpha", String(blurActive * 0.51));

      s.setProperty("--title-y", `${introExit * -210}px`);
      s.setProperty("--title-scale", String(1 - introExit * 0.08));
      s.setProperty("--title-opacity", String(1 - introExit));

      s.setProperty("--bridge-x", `calc(-50% + ${mouseX * 18}px)`);
      s.setProperty("--bridge-y", `${mouseY * 8 + sharedHeroY - frame2.exit * 760}px`);
      s.setProperty("--bridge-bottom", `${5 - frame2.enter * 13}vh`);
      s.setProperty("--bridge-width", `${67.2 + frame2.enter * 37.8}vw`);
      s.setProperty("--bridge-scale", String(1.02 + sharedHeroScale + frame2.exit * 0.46));

      s.setProperty("--split-left-x", `calc(-50% + ${-splitDrift * 46}vw + ${mouseX * 22}px)`);
      s.setProperty("--split-left-y", `${mouseY * 10 + sharedHeroY - splitDrift * 180}px`);
      s.setProperty("--split-left-scale", String(1 + sharedHeroScale + frame2.enter * 0.74));
      s.setProperty("--split-right-x", `calc(-50% + ${splitDrift * 46}vw + ${mouseX * 22}px)`);
      s.setProperty("--split-right-y", `${mouseY * 10 + sharedHeroY - splitDrift * 180}px`);
      s.setProperty("--split-right-scale", String(1 + sharedHeroScale + frame2.enter * 0.74));

      s.setProperty("--frame2-opacity", String(frame2Opacity));
      s.setProperty("--frame2-x", `calc(-50% + ${mouseX * 10}px)`);
      s.setProperty("--frame2-y", `calc(-50% + ${mouseY * 8 - frame2.exit * 150}px)`);
      s.setProperty("--frame2-scale", String(1.06 + frame2.enter * 0.08 + frame2.exit * 0.08));

      s.setProperty("--intro-copy-y", `${introExit * 90}px`);
      s.setProperty("--intro-copy-opacity", String(1 - introExit));
      s.setProperty("--intro-copy-pointer", introExit < 0.65 ? "auto" : "none");
      s.setProperty("--panel2-opacity", String(panel2Opacity));
      s.setProperty("--panel2-y", `calc(-50% + ${-frame2.exit * 86 + (1 - frame2.enter) * 58}px)`);
      s.setProperty("--panel3-opacity", String(panel3Opacity));
      s.setProperty("--panel3-y", `calc(-50% + ${-frame3.exit * 86 + (1 - frame3.enter) * 58}px)`);
      s.setProperty("--panel3-pointer", panel3Opacity > 0.5 ? "auto" : "none");

      s.setProperty("--sights-opacity", String(sightsEnter));
      s.setProperty("--sights-controls-opacity", String(sightsControlsEnter));
      controls.classList.toggle(styles.isReady, sightsControlsEnter > 0.98);
      s.setProperty("--sights-visibility", sightsEnter > 0.01 ? "visible" : "hidden");
      s.setProperty("--sights-y", "0px");
      s.setProperty("--sights-enter-x", `${(1 - sightsEnter) * 420}vw`);
      s.setProperty("--sights-scale", String(1 / backScale));
      s.setProperty("--sights-top", `${sightsParentTop}px`);
      s.setProperty("--sights-screen-top", `${sightsScreenTop}px`);

      if (
        Math.abs(smoothScroll - targetScroll) > 0.08 ||
        Math.abs(mouseX - targetMouseX) > 0.001 ||
        Math.abs(mouseY - targetMouseY) > 0.001
      ) {
        requestTick();
      }
    };

    const requestTick = () => {
      if (rafPending) return;
      rafPending = true;
      rafId = window.requestAnimationFrame(update);
    };

    const onScroll = () => requestTick();
    const onResize = () => {
      updateSightSlider();
      requestTick();
    };
    const onPointerMove = (e) => {
      targetMouseX = e.clientX / window.innerWidth - 0.5;
      targetMouseY = e.clientY / window.innerHeight - 0.5;
      requestTick();
    };

    const prevBtn = controls.querySelector(`.${styles.sightPrev}`);
    const nextBtn = controls.querySelector(`.${styles.sightNext}`);
    const onPrev = () => moveSightSlider(-1);
    const onNext = () => moveSightSlider(1);

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    track.addEventListener("transitionend", normalizeSightSlider);
    track.addEventListener("click", handleCardActivate);
    track.addEventListener("keydown", handleCardKeyDown);
    prevBtn?.addEventListener("click", onPrev);
    nextBtn?.addEventListener("click", onNext);

    updateSightSlider();
    requestTick();

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onPointerMove);
      track.removeEventListener("transitionend", normalizeSightSlider);
      track.removeEventListener("click", handleCardActivate);
      track.removeEventListener("keydown", handleCardKeyDown);
      prevBtn?.removeEventListener("click", onPrev);
      nextBtn?.removeEventListener("click", onNext);
    };
  }, [sliderCardsData]);

  // Restrained editorial entrance animation for ROAMY (letter stagger) + VIBES (gold glide)
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return undefined;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches) return undefined;

    const ctx = gsap.context(() => {
      gsap.from(".rv-brand-letter", {
        y: 16,
        opacity: 0,
        duration: 0.68,
        stagger: 0.055,
        delay: 0.08,
        ease: "power3.out",
        clearProps: "transform",
      });
      gsap.from(".rv-brand-vibes", {
        y: 16,
        opacity: 0,
        duration: 0.78,
        delay: 0.36,
        ease: "power3.out",
        clearProps: "transform",
      });
    }, section);

    return () => ctx.revert();
  }, []);

  const destCount = metrics?.published_destinations_count ?? 0;
  const pkgCount = metrics?.published_packages_count ?? 0;

  return (
    <section
      id="home"
      ref={sectionRef}
      className={styles.cinemaScroll}
      aria-label="Roamy Vibes cinematic scroll story"
    >
      <div className={styles.stage}>
        <div className={styles.world}>
          <img className={`${styles.sceneImg} ${styles.skyImg}`} src={SCENE_ASSETS.sky} alt="" />

          <div className={styles.backStack}>
            <img
              className={`${styles.sceneImg} ${styles.backImg} ${styles.backFour}`}
              src={SCENE_ASSETS.backFour}
              alt=""
            />

            <section className={styles.sightsSlider} aria-label="Roamy Vibes featured destinations slider">
              <div ref={trackRef} className={styles.sightsTrack}>
                {clonedCards.map((card) => (
                  <article
                    key={`${card.id}-${card.sightIndex}`}
                    data-sight-index={card.sightIndex}
                    className={styles.sightCard}
                    tabIndex={0}
                    role="button"
                    aria-label={`Open ${card.name} destination card`}
                  >
                    <span className={styles.sightKicker}>{card.kicker}</span>
                    <img className={styles.sightPin} src={card.pin} alt="" />
                    <h3>{card.name}</h3>
                    <p>
                      {card.description ||
                        "Curated Roamy Vibes holiday escape with AI trip recommendations."}
                    </p>
                  </article>
                ))}
              </div>
            </section>

            <img
              className={`${styles.sceneImg} ${styles.backImg} ${styles.backBazaar}`}
              src={SCENE_ASSETS.bazaar}
              alt=""
            />
          </div>

          <div ref={controlsRef} className={styles.sightsControls} aria-label="Slider controls">
            <button type="button" className={`${styles.sightNav} ${styles.sightPrev}`} aria-label="Previous destination">
              &larr;
            </button>
            <button type="button" className={`${styles.sightNav} ${styles.sightNext}`} aria-label="Next destination">
              &rarr;
            </button>
          </div>

          <div className={styles.skyTitleScrim} aria-hidden="true" />

          <h1 className={styles.heroTitle} aria-label="Roamy Vibes">
            <span className={styles.brandWordRoamy} aria-hidden="true">
              {["R", "O", "A", "M", "Y"].map((ch, idx) => (
                <span key={idx} className={`${styles.brandLetter} rv-brand-letter`}>
                  {ch}
                </span>
              ))}
            </span>
            <span className={styles.brandSpacer} aria-hidden="true">
              {" "}
            </span>
            <span
              className={`${styles.brandWordVibes} rv-brand-vibes`}
              data-text="VIBES"
              aria-hidden="true"
            >
              VIBES
            </span>
          </h1>

          <img
            className={`${styles.sceneImg} ${styles.splitframeImg} ${styles.splitframeLeft}`}
            src={SCENE_ASSETS.splitLeft}
            alt=""
          />
          <img
            className={`${styles.sceneImg} ${styles.splitframeImg} ${styles.splitframeRight}`}
            src={SCENE_ASSETS.splitRight}
            alt=""
          />

          <img className={`${styles.sceneImg} ${styles.bridgeImg}`} src={SCENE_ASSETS.bridge} alt="" />
          <img className={`${styles.sceneImg} ${styles.frameTwoImg}`} src={SCENE_ASSETS.frameTwo} alt="" />

          <div className={styles.shade} />
        </div>

        {/* Stage 1 Intro Copy — Existing Roamy Vibes Hero Text & CTAs */}
        <section className={styles.introCopy} aria-label="Roamy Vibes overview">
          <div className={styles.heroEyebrow}>AI-Powered Tours &amp; Travels</div>
          <p className={styles.introHeadline}>Your Journey Begins with Roamy Vibes</p>
          <p className={styles.introSublead}>
            Discover the world with AI-powered travel planning.
          </p>

          <div className={styles.introCtaRow}>
            <button
              type="button"
              className={styles.ctaCreamPill}
              onClick={() => onExploreDestinations?.()}
            >
              Explore Destinations
            </button>
            <button
              type="button"
              className={styles.ctaGhostPill}
              onClick={() => onExploreAi?.()}
            >
              Meet Your AI Travel Guide
            </button>
          </div>

          <div className={styles.heroTags} aria-label="Roamy Vibes highlights">
            <span>Curated Global Escapes</span>
            <span>AI Travel Guide Concierge</span>
            <span>Protected Client Portal</span>
          </div>
        </section>

        {/* Stage 2 Story Panel — Live Platform Numbers & Chapter Copy */}
        <section
          className={`${styles.storyPanel} ${styles.storyPanelBridge}`}
          aria-label="Roamy Vibes journey highlights"
        >
          <h2>Crafted Around Every Chapter of Your Journey.</h2>
          <p>
            Built on live platform operations—combining AI planning agility with transparent specialist support.
          </p>
          <dl className={styles.facts}>
            <div>
              <dt>{destCount || 61}</dt>
              <dd>Published destinations across India and the world</dd>
            </div>
            <div>
              <dt>{pkgCount || 18}</dt>
              <dd>Curated holiday packages &amp; AI itineraries</dd>
            </div>
          </dl>
        </section>

        {/* Stage 3 Story Panel — Open Horizon CTA */}
        <section
          className={`${styles.storyPanel} ${styles.storyPanelBazaar}`}
          aria-label="AI Travel Guide and Planning Philosophy"
        >
          <h2>Where Smart Technology Meets Human Travel Care.</h2>
          <p>
            Discover upcoming escapes, ask our Voice AI Travel Guide, and access detailed itineraries inside your Customer Portal.
          </p>
          <button
            type="button"
            className={styles.noteButton}
            onClick={() => onExploreDestinations?.()}
          >
            <span aria-hidden="true">&#8599;</span>
            <span>Explore Published Destinations</span>
          </button>
        </section>
      </div>
    </section>
  );
}
