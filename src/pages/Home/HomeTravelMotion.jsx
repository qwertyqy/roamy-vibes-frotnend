import styles from "./HomeTravelMotion.module.css";

function CloudSvg() {
  return (
    <svg
      viewBox="0 0 180 68"
      fill="currentColor"
      width="100%"
      style={{ display: "block", height: "auto" }}
      aria-hidden="true"
    >
      <path d="M36 56h106c14.4 0 26-10.2 26-22.8 0-11.5-9.7-21-22.4-22.5C140.4 4.2 131.6 0 121.5 0c-13.2 0-24.4 8.2-28.4 19.6-3.7-2.4-8.2-3.8-13.1-3.8-12.3 0-22.4 9.1-23.4 20.6C44.9 37.3 36 45.7 36 56z" />
    </svg>
  );
}

function PinSvg() {
  return (
    <svg
      width="20"
      height="24"
      viewBox="0 0 24 28"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path
        d="M20 11c0 6.5-8 14-8 14s-8-7.5-8-14a8 8 0 1 1 16 0Z"
        fill="currentColor"
        fillOpacity="0.16"
      />
      <circle cx="12" cy="11" r="2.8" fill="currentColor" />
    </svg>
  );
}

/** Sleek jetliner SVG oriented left-to-right (+X) so nose leads forward along the flight path. */
function AirplaneSvg() {
  return (
    <svg width="56" height="28" viewBox="0 0 64 32" fill="none" aria-hidden="true">
      {/* Subtle jet stream lines behind tail */}
      <path d="M2 15.5h8" stroke="rgba(255,255,255,0.45)" strokeWidth="1.1" strokeLinecap="round" />
      <path d="M4 18.5h6" stroke="rgba(217,181,109,0.5)" strokeWidth="1" strokeLinecap="round" />

      {/* Rear wing (far side) */}
      <path d="M28 14L20 6h4.2l11.2 8H28Z" fill="#cdebf0" opacity="0.82" />

      {/* Tail vertical stabilizer */}
      <path d="M11 14L6 6.5h4.2L17.5 14H11Z" fill="#0e9ead" />
      <path d="M7.6 8.5h3.2" stroke="#d9b56d" strokeWidth="1.2" strokeLinecap="round" />

      {/* Main fuselage */}
      <path
        d="M9 15.5c0-1.9 1.6-3.2 4-3.2h33.5c5.8 0 11.8 2.1 13.8 3.9.4.35.4.95 0 1.3-2 1.8-8 3.5-13.8 3.5H14.5c-3 0-5.5-2.3-5.5-5.5Z"
        fill="#ffffff"
      />

      {/* Luxury Midnight Navy + Champagne Gold cabin stripe */}
      <path d="M13 17.3h37.5" stroke="#d9b56d" strokeWidth="1.3" strokeLinecap="round" />
      <path d="M47 13.8c2.6.4 4.8 1.2 6.2 2.1h-6.2v-2.1Z" fill="#0b3049" />

      {/* Cabin windows */}
      <circle cx="21" cy="15.2" r="0.85" fill="#0b3049" opacity="0.7" />
      <circle cx="24.5" cy="15.2" r="0.85" fill="#0b3049" opacity="0.7" />
      <circle cx="28" cy="15.2" r="0.85" fill="#0b3049" opacity="0.7" />
      <circle cx="31.5" cy="15.2" r="0.85" fill="#0b3049" opacity="0.7" />
      <circle cx="35" cy="15.2" r="0.85" fill="#0b3049" opacity="0.7" />
      <circle cx="38.5" cy="15.2" r="0.85" fill="#0b3049" opacity="0.7" />
      <circle cx="42" cy="15.2" r="0.85" fill="#0b3049" opacity="0.7" />

      {/* Near wing & turbine pod */}
      <path d="M29 18.2L19.5 27h4.8l12.5-8.8H29Z" fill="#eef6f8" />
      <rect x="27" y="21.4" width="6.5" height="2.6" rx="1.3" fill="#0b3049" />
      <circle cx="33.2" cy="22.7" r="1.1" fill="#d9b56d" />
    </svg>
  );
}

/** Reusable rotating spoked wheel with rim, tire, and gold center hub. */
function WheelSvg({ cx, cy, r = 5.2 }) {
  const inner = (r * 0.56).toFixed(2);
  const offset = (r * 0.48).toFixed(2);
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill="#0b2233" stroke="#1e3d54" strokeWidth="0.9" />
      <g className={styles.wheelSpin}>
        <circle cx={cx} cy={cy} r={inner} fill="#dce7ed" />
        <line x1={cx - Number(offset)} y1={cy} x2={cx + Number(offset)} y2={cy} stroke="#0b3049" strokeWidth="0.9" />
        <line x1={cx} y1={cy - Number(offset)} x2={cx} y2={cy + Number(offset)} stroke="#0b3049" strokeWidth="0.9" />
        <circle cx={cx} cy={cy} r="1.3" fill="#d9b56d" />
      </g>
    </g>
  );
}

/** Luxury Tourer Sedan oriented left-to-right (+X) for section transition after Popular Packages. */
function CarSvg() {
  return (
    <svg width="86" height="36" viewBox="0 0 96 40" fill="none" aria-hidden="true">
      {/* Ground shadow & warm headlight beam */}
      <ellipse cx="47" cy="34.5" rx="34" ry="3.2" fill="rgba(11,48,73,0.22)" />
      <path d="M84 23l11-2.5v5.5L84 25v-2Z" fill="url(#rvHeadlight)" opacity="0.7" />
      <defs>
        <linearGradient id="rvHeadlight" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#f3d9a2" stopOpacity="0.8" />
          <stop offset="100%" stopColor="#f3d9a2" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Body shell */}
      <path
        d="M11 26v-5.2c0-1.6 1-2.9 2.5-3.4l8.5-2.6 10.5-6.6c1.6-1 3.4-1.5 5.3-1.5h19.2c2.2 0 4.3.7 6 2.1l8.6 6.8 10 2.1c2 .4 3.4 2.1 3.4 4.1V26c0 1.4-1.1 2.5-2.5 2.5H13.5c-1.4 0-2.5-1.1-2.5-2.5Z"
        fill="#0b3049"
        stroke="#0e9ead"
        strokeWidth="1.2"
      />
      {/* Roof & window silhouette */}
      <path
        d="M27.5 16l8-5.4c1-.7 2.2-1 3.4-1h16.5c1.5 0 2.9.6 4 1.6l5.6 4.8H27.5Z"
        fill="#0e9ead"
        fillOpacity="0.38"
        stroke="#d9b56d"
        strokeWidth="0.9"
      />
      {/* Window pillar */}
      <line x1="46.5" y1="9.6" x2="46.5" y2="16" stroke="#0b3049" strokeWidth="1.6" />
      {/* Gold beltline trim & tail light / headlight */}
      <path d="M16 19.6h62" stroke="#d9b56d" strokeWidth="1.2" strokeLinecap="round" opacity="0.9" />
      <rect x="11.2" y="19" width="3.2" height="2.6" rx="1" fill="#f2674a" />
      <rect x="81.2" y="21.4" width="3.6" height="2.4" rx="1" fill="#f7e3b2" />
      {/* Wheel arches */}
      <path d="M21 28.5a7.2 7.2 0 0 1 14.4 0" fill="#071926" />
      <path d="M61 28.5a7.2 7.2 0 0 1 14.4 0" fill="#071926" />

      <WheelSvg cx={28.2} cy={28.6} r={5.4} />
      <WheelSvg cx={68.2} cy={28.6} r={5.4} />
    </svg>
  );
}

/** Modern Luxury Tourist Coach Bus oriented left-to-right (+X) for transition after Group Tours. */
function BusSvg() {
  return (
    <svg width="106" height="42" viewBox="0 0 116 44" fill="none" aria-hidden="true">
      {/* Ground shadow & headlight glow */}
      <ellipse cx="56" cy="39" rx="45" ry="3.2" fill="rgba(11,48,73,0.22)" />
      <path d="M104 28.5l11-2v6l-11-1.5v-2.5Z" fill="url(#rvBusBeam)" opacity="0.7" />
      <defs>
        <linearGradient id="rvBusBeam" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#f3d9a2" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#f3d9a2" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Roof AC pod */}
      <rect x="34" y="5.5" width="34" height="3.2" rx="1.6" fill="#0e9ead" />

      {/* Coach body */}
      <path
        d="M10 31.5V12.5c0-2.5 2-4.5 4.5-4.5h78c3.6 0 6.8 2.2 8.2 5.5l4.3 10.2c.4 1 .6 2 .6 3.1v4.7c0 1.4-1.1 2.5-2.5 2.5H12.5c-1.4 0-2.5-1.1-2.5-2.5Z"
        fill="#0b3049"
        stroke="#0e9ead"
        strokeWidth="1.2"
      />
      {/* Roofline Champagne Gold accent */}
      <path d="M13 10.5h79" stroke="#d9b56d" strokeWidth="1.3" strokeLinecap="round" />

      {/* Panoramic coach windows + sloped front windshield */}
      <rect x="15" y="13" width="13.5" height="8.5" rx="1.6" fill="#1cc2d4" fillOpacity="0.34" stroke="#7ee7f2" strokeWidth="0.7" />
      <rect x="31" y="13" width="13.5" height="8.5" rx="1.6" fill="#1cc2d4" fillOpacity="0.34" stroke="#7ee7f2" strokeWidth="0.7" />
      <rect x="47" y="13" width="13.5" height="8.5" rx="1.6" fill="#1cc2d4" fillOpacity="0.34" stroke="#7ee7f2" strokeWidth="0.7" />
      <rect x="63" y="13" width="13.5" height="8.5" rx="1.6" fill="#1cc2d4" fillOpacity="0.34" stroke="#7ee7f2" strokeWidth="0.7" />
      <path
        d="M79 13h11.5c2 0 3.7 1.2 4.5 3l2.2 5.5H79V13Z"
        fill="#d9b56d"
        fillOpacity="0.35"
        stroke="#f3d9a2"
        strokeWidth="0.8"
      />

      {/* Side livery accent wave */}
      <path d="M12 24.5h88" stroke="#0e9ead" strokeWidth="1.6" />
      <path d="M12 26.5h65" stroke="#d9b56d" strokeWidth="1.1" opacity="0.85" />

      {/* Rear marker & front headlight */}
      <rect x="10.2" y="26" width="3" height="3.2" rx="1" fill="#f2674a" />
      <rect x="101.5" y="27.5" width="3.8" height="2.8" rx="1" fill="#f7e3b2" />

      {/* Wheel arches & rotating wheels */}
      <path d="M21 34a7 7 0 0 1 14 0" fill="#071926" />
      <path d="M77 34a7 7 0 0 1 14 0" fill="#071926" />
      <WheelSvg cx={28} cy={34} r={5.4} />
      <WheelSvg cx={84} cy={34} r={5.4} />
    </svg>
  );
}

/** Touring Motorcycle oriented left-to-right (+X) for scenic transition after Trending Tours. */
function MotorcycleSvg() {
  return (
    <svg width="72" height="38" viewBox="0 0 80 42" fill="none" aria-hidden="true">
      {/* Ground shadow & warm headlight beam */}
      <ellipse cx="40" cy="36.5" rx="28" ry="2.8" fill="rgba(11,48,73,0.22)" />
      <path d="M65 16.5l12-2v5l-12-1v-2Z" fill="url(#rvMotoBeam)" opacity="0.75" />
      <defs>
        <linearGradient id="rvMotoBeam" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#f3d9a2" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#f3d9a2" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Wheels */}
      <WheelSvg cx={18} cy={29} r={7.2} />
      <WheelSvg cx={58} cy={29} r={7.2} />

      {/* Rear swingarm & exhaust */}
      <path d="M18 29l15-3h10" stroke="#0b3049" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M12 27.5l17-1" stroke="#64748b" strokeWidth="2.4" strokeLinecap="round" />

      {/* Engine block */}
      <rect x="31" y="21" width="11" height="8" rx="2" fill="#0b3049" stroke="#d9b56d" strokeWidth="0.9" />

      {/* Front fork */}
      <line x1="48" y1="12" x2="58" y2="29" stroke="#0b3049" strokeWidth="2.6" strokeLinecap="round" />

      {/* Touring saddle, fuel tank & fairing */}
      <path d="M17 19c4-1.5 9-1.2 14 .5l5-3.8c3.5-2.5 8.5-2.5 13 .2l4.5 2.6-4.5 4H26l-9-3.5Z" fill="#0e9ead" stroke="#0b3049" strokeWidth="1.1" />
      <path d="M35 16.2c3-1.4 7-1.4 10.5.3" stroke="#d9b56d" strokeWidth="1.5" strokeLinecap="round" />

      {/* Windscreen & handlebars */}
      <path d="M47.5 12l4-4.5c1.5 1.2 2.2 2.8 2 4.8l-6-.3Z" fill="#7ee7f2" fillOpacity="0.55" stroke="#0b3049" strokeWidth="0.9" />
      <path d="M44 10.5l4 1.5" stroke="#0b3049" strokeWidth="2" strokeLinecap="round" />

      {/* Tail lamp & headlight */}
      <circle cx="15.5" cy="19.5" r="1.6" fill="#f2674a" />
      <circle cx="56" cy="17.2" r="2.1" fill="#f7e3b2" stroke="#0b3049" strokeWidth="0.8" />
    </svg>
  );
}

/** Decorative animated sky, clouds, pins, and left-to-right airplane along curved dotted flight arc for Hero. */
export function HeroTravelBackdrop() {
  return (
    <div className={styles.heroTravelLayer} aria-hidden="true">
      <div className={styles.skyAtmosphere} />

      {/* Drifting Clouds */}
      <div className={`${styles.cloud} ${styles.cloudOne}`}>
        <CloudSvg />
      </div>
      <div className={`${styles.cloud} ${styles.cloudTwo}`}>
        <CloudSvg />
      </div>
      <div className={`${styles.cloud} ${styles.cloudThree}`}>
        <CloudSvg />
      </div>

      {/* Subtle Ambient Particles */}
      <span className={`${styles.particle} ${styles.p1}`} />
      <span className={`${styles.particle} ${styles.p2}`} />
      <span className={`${styles.particle} ${styles.p3}`} />
      <span className={`${styles.particle} ${styles.p4}`} />
      <span className={`${styles.particle} ${styles.p5}`} />
      <span className={`${styles.particle} ${styles.p6}`} />
      <span className={`${styles.particle} ${styles.p7}`} />
      <span className={`${styles.particle} ${styles.p8}`} />

      {/* Floating Destination Pins */}
      <div className={`${styles.floatingPin} ${styles.pinLeft}`}>
        <PinSvg />
        <span className={styles.pinPulse} />
      </div>
      <div className={`${styles.floatingPin} ${styles.pinRightUpper}`}>
        <PinSvg />
        <span className={styles.pinPulse} />
      </div>
      <div className={`${styles.floatingPin} ${styles.pinRightLower}`}>
        <PinSvg />
        <span className={styles.pinPulse} />
      </div>

      {/* Curved Dotted Flight Arc & Right-Facing Airplane Aligned to Curve */}
      <div className={styles.flightCorridor}>
        <svg className={styles.flightArcSvg} viewBox="0 0 1440 170" preserveAspectRatio="none">
          <path d="M 0 108 Q 720 12 1440 96" className={styles.flightTrailPath} />
        </svg>
        <div className={styles.airplaneMover}>
          <AirplaneSvg />
        </div>
      </div>
    </div>
  );
}

/** Animated route line + destination pin that activates when Holiday Planner enters viewport. */
export function WizardRouteRibbon({ visible }) {
  return (
    <div
      className={`${styles.wizardRibbonWrap} ${visible ? styles.wizardRibbonVisible : ""}`}
      aria-hidden="true"
    >
      <svg className={styles.wizardRibbonSvg} viewBox="0 0 680 34" preserveAspectRatio="xMidYMid meet">
        <defs>
          <linearGradient id="rvWizardGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#0e9ead" />
            <stop offset="100%" stopColor="#d9b56d" />
          </linearGradient>
        </defs>
        <circle cx="14" cy="20" r="4.5" fill="#0e9ead" />
        <path d="M 18 20 Q 340 4 646 20" className={styles.wizardRouteTrack} />
        <path d="M 18 20 Q 340 4 646 20" className={styles.wizardRouteActive} />
        <g transform="translate(644, 2)">
          <g className={styles.wizardPinAnchor}>
            <path
              d="M12 2a7 7 0 0 0-7 7c0 4.8 7 11.5 7 11.5s7-6.7 7-11.5a7 7 0 0 0-7-7Z"
              fill="#d9b56d"
              stroke="#0b3049"
              strokeWidth="1.3"
            />
            <circle cx="12" cy="9" r="2.2" fill="#0b3049" />
          </g>
        </g>
      </svg>
    </div>
  );
}

/** Dedicated between-section scenic road & route transitions for Car, Bus, and Motorcycle. */
export function RouteTransitionTrack({ variant = "car" }) {
  const isBus = variant === "bus";
  const isMoto = variant === "motorcycle";
  const bandClass = isBus
    ? `${styles.transitionBand} ${styles.transitionBusBand}`
    : isMoto
    ? `${styles.transitionBand} ${styles.transitionMotoBand}`
    : `${styles.transitionBand} ${styles.transitionCarBand}`;

  return (
    <div className={bandClass} data-vehicle={variant} aria-hidden="true">
      {/* Subtle roadside distance milestones */}
      <span className={`${styles.milestoneMarker} ${styles.markerLeft}`} />
      <span className={`${styles.milestoneMarker} ${styles.markerRight}`} />

      <svg className={styles.roadSvg} viewBox="0 0 1440 72" preserveAspectRatio="none">
        {isBus ? (
          <>
            <path d="M 0 54 Q 720 26 1440 54" className={styles.roadShoulderCurve} />
            <path d="M 0 54 Q 720 26 1440 54" className={styles.roadDashCurveSection} />
          </>
        ) : isMoto ? (
          <>
            <path d="M 0 52 Q 360 36 720 48 T 1440 50" className={styles.roadShoulderCurve} />
            <path d="M 0 52 Q 360 36 720 48 T 1440 50" className={styles.roadDashCurveSection} />
          </>
        ) : (
          <>
            <path d="M 0 50 L 1440 50" className={styles.roadShoulderCurve} />
            <path d="M 0 50 L 1440 50" className={styles.roadDashCurveSection} />
          </>
        )}
      </svg>

      <div
        className={
          isBus ? styles.busMover : isMoto ? styles.motoMover : styles.carMover
        }
      >
        {isBus ? <BusSvg /> : isMoto ? <MotorcycleSvg /> : <CarSvg />}
      </div>
    </div>
  );
}
