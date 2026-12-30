import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { createLead } from "../../services/lead.service";
import { errorMessage } from "../../services/api";
import { WHATSAPP_NUMBER } from "../../config/api";
import { CLOUD_B64 } from "./cloudImg";
import "./landing.css";

const NAV = [
  ["Home", "#home"],
  ["Explore", "#destinations"],
  ["Packages", "#why-us"],
  ["About Us", "#about"],
  ["Contact", "#contact"],
];

const DEST = [
  {
    id: "switzerland",
    name: "Switzerland",
    country: "Switzerland",
    tagline: "Majestic Alpine Summits & Crystal Lakes",
    season: "June – October (Hiking) | Dec – April (Skiing)",
    img: "photo-1530122037265-a5f1f91d3b99",
    by: "Ricardo Gomez Angel",
    ov: "From the soaring pyramid of the Matterhorn to the turquoise mirrors of Lake Brienz and Lake Geneva, Switzerland is the zenith of alpine elegance.",
    hl: ["Matterhorn in Zermatt", "Jungfraujoch Top of Europe", "Glacier Express scenic rail", "Lake Lucerne paddle steamers"],
    ac: ["Scenic train journeys", "Alpine glacier walking", "Fondue dining", "Mountain biking"],
    days: "7 to 10 days",
    tier: "Luxury",
  },
  {
    id: "maldives",
    name: "Maldives",
    country: "Maldives",
    tagline: "Turquoise Lagoons & Private Overwater Villas",
    season: "November – April (Dry Sunny Season)",
    img: "photo-1514282401047-d79a71a590e8",
    by: "Colin Watts",
    ov: "A constellation of 1,200 coral atolls adrift in the Indian Ocean, delivering unparalleled luxury, barefoot privacy, and pristine coral reefs.",
    hl: ["Overwater ocean pool villas", "Baa Atoll UNESCO Biosphere", "Underwater restaurants", "Sandbank sunset retreats"],
    ac: ["Manta ray snorkeling", "Scuba diving", "Seaplane photography", "Ayurvedic ocean spas"],
    days: "4 to 6 days",
    tier: "Ultra-Luxury",
  },
  {
    id: "bali",
    name: "Bali",
    country: "Indonesia",
    tagline: "Island of the Gods, Temples & Emerald Terraces",
    season: "April – October (Dry Season)",
    img: "photo-1537996194471-e657df975ab4",
    by: "Oliver Sjöström",
    ov: "An intoxicating blend of Hindu spiritual rituals, dramatic clifftop temples, world-class surf breaks, and lush jungle ravines in Ubud.",
    hl: ["Uluwatu Sunset Temple", "Tegallalang Rice Terraces", "Mount Batur sunrise trek", "Nusa Penida Kelingking Beach"],
    ac: ["Yoga retreats", "Surfing", "Volcano trekking", "Traditional craft workshops"],
    days: "7 to 9 days",
    tier: "Moderate to Luxury",
  },
  {
    id: "paris",
    name: "Paris",
    country: "France",
    tagline: "The City of Light, Art & Timeless Elegance",
    season: "April – June | September – November",
    img: "photo-1502602898657-3e91760cbb34",
    by: "Chris Karidis",
    ov: "The global epicenter of haute couture, gastronomy, and architectural splendour, adorned by the Seine and world-renowned museums.",
    hl: ["Eiffel Tower", "The Louvre Museum", "Montmartre & Sacré-Cœur", "Champs-Élysées & Arc de Triomphe"],
    ac: ["Seine dinner cruises", "Boutique shopping", "Michelin-starred dining", "Art gallery walks"],
    days: "4 to 6 days",
    tier: "Premium",
  },
  {
    id: "japan",
    name: "Japan",
    country: "Japan",
    tagline: "Ancient Traditions Dancing with Neon Futures",
    season: "March – May (Sakura) | October – November (Autumn Leaves)",
    img: "photo-1493976040374-85c8e12f0c0e",
    by: "Su San Lee",
    ov: "From Kyoto's tranquil zen gardens and ancient geisha districts to Tokyo's pulsating skyline and the serene silhouette of Mount Fuji.",
    hl: ["Mount Fuji", "Kyoto Fushimi Inari-taisha", "Tokyo Shibuya Crossing", "Hiroshima Peace Memorial"],
    ac: ["Bullet train exploration", "Ryokan hot spring baths", "Tea ceremonies", "Gastronomic food markets"],
    days: "9 to 14 days",
    tier: "Premium",
  },
  {
    id: "dubai",
    name: "Dubai",
    country: "United Arab Emirates",
    tagline: "Futuristic Metropolis & Golden Arabian Deserts",
    season: "November – March (Pleasant Warmth)",
    img: "photo-1512453979798-5ea266f8880c",
    by: "ZQ Lee",
    ov: "A glittering skyline rising from desert sands, offering iconic architectural wonders, luxury yacht cruises, and exhilarating desert safaris.",
    hl: ["Burj Khalifa", "The Palm Jumeirah", "Desert Conservation Reserve", "Dubai Marina skyline"],
    ac: ["Dune bashing & desert stargazing", "Helicopter city tours", "Mega-mall shopping", "Fine dining lounges"],
    days: "4 to 6 days",
    tier: "Luxury",
  },
  {
    id: "kerala",
    name: "Kerala",
    country: "India",
    tagline: "God's Own Country: Backwaters, Spices & Misty Hills",
    season: "September – March (Mild & Pleasant)",
    img: "photo-1602216056096-3b40cc0c9944",
    by: "Abhiram P",
    ov: "Lush tropical canals, rolling tea plantations in Munnar, spice hills of Thekkady, and ancient Ayurvedic wellness traditions.",
    hl: ["Alleppey Houseboat Backwaters", "Munnar Tea Plantations", "Periyar Tiger Reserve", "Fort Kochi Colonial Heritage"],
    ac: ["Houseboat cruising", "Ayurvedic rejuvenation", "Kathakali performances", "Spice trail walks"],
    days: "5 to 8 days",
    tier: "Moderate to Luxury",
  },
  {
    id: "kashmir",
    name: "Kashmir",
    country: "India",
    tagline: "Paradise on Earth: Snow Summits & Floating Gardens",
    season: "April – October (Spring/Summer) | Dec – Feb (Snow)",
    img: "photo-1595815771614-ade9d652a65d",
    by: "Aayush Srivastava",
    ov: "Cradled by the Himalayas, Kashmir dazzles with mirror-like Dal Lake, cedar-forested valleys, and Asia's highest ski cable cars in Gulmarg.",
    hl: ["Dal Lake Shikara & Houseboats", "Gulmarg Gondola 3,980m", "Betaab Valley in Pahalgam", "Shalimar & Nishat Mughal Gardens"],
    ac: ["Shikara rides", "Snowboarding & skiing", "Pashmina artisan visits", "High-altitude trekking"],
    days: "5 to 7 days",
    tier: "Moderate to Premium",
  },
  {
    id: "thailand",
    name: "Thailand",
    country: "Thailand",
    tagline: "Golden Temples, Limestone Cliffs & Tropical Welcomes",
    season: "November – April (Cool & Dry)",
    img: "photo-1528181304800-259b08848526",
    by: "Mathew Schwartz",
    ov: "From Bangkok's ornate Grand Palace and vibrant river markets to the dramatic emerald waters of Krabi and Phuket.",
    hl: ["Phi Phi & Railay Beach", "Grand Palace in Bangkok", "Chiang Mai Elephant Sanctuaries", "Ayutthaya Historical Park"],
    ac: ["Island hopping by longtail boat", "Thai culinary classes", "Night market exploration", "Scuba diving in the Andaman"],
    days: "7 to 10 days",
    tier: "Moderate to Luxury",
  },
];

const PIL = [
  {
    title: "Personalized Journeys",
    desc: "Tailor-made itineraries shaped around your personal passions, travel pace, and preferred level of boutique luxury.",
    icon: (
      <>
        <path d="m12 3 1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9Z" />
        <path d="M5 3v4M3 5h4M19 17v4M17 19h4" />
      </>
    ),
  },
  {
    title: "Domestic & International Tours",
    desc: "From the untouched tranquil valleys of Kashmir and Kerala to the iconic peaks of Switzerland and cultural avenues of Japan.",
    icon: (
      <>
        <circle cx="12" cy="12" r="10" />
        <path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10Z" />
      </>
    ),
  },
  {
    title: "Private Bespoke Experiences",
    desc: "Exclusive access to private mountain guides, after-hours museum entries, and intimate family retreats.",
    icon: (
      <>
        <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1Z" />
        <path d="m9 12 2 2 4-4" />
      </>
    ),
  },
  {
    title: "Small-Group Adventures",
    desc: "Carefully sized small-group journeys with fixed departure dates, guaranteed seat counts, and like-minded companions.",
    icon: (
      <>
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
      </>
    ),
  },
  {
    title: "Dedicated 24/7 Assistance",
    desc: "A continuous human concierge connection to assist with flight changes, local tips, and on-trip requests across all timezones.",
    icon: (
      <path d="M3 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a9 9 0 0 1 18 0v7a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3" />
    ),
  },
];

const FINSP = [
  ["switzerland", "Switzerland Alps"],
  ["maldives", "Maldives Atolls"],
  ["japan", "Japan Golden Route"],
  ["kerala", "Kerala Backwaters & Munnar"],
  ["paris", "Paris & Riviera"],
];

const VAC = [
  "Private Bespoke Expedition",
  "Small Group Cultural Tour",
  "Luxury Honeymoon & Romance",
  "Family Explorer Vacation",
  "High-Altitude Trek & Adventure",
  "Wellness & Rejuvenation Retreat",
];

const CHIPS = [
  { id: "explore", label: "Explore destinations", res: "Here are some amazing destinations you can explore:", link: "#destinations", ll: "View Destinations →" },
  { id: "packages", label: "Discover packages", res: "Browse our curated tour packages:", link: "#why-us", ll: "See What We Offer →" },
  {
    id: "details",
    label: "Package details",
    res: "Some of our popular packages:\n\n• Swiss Alpine Grandeur — 8 days\n• Kerala Backwaters — 6 days\n• Japan Golden Route — 10 days\n• Maldives Overwater — 5 days\n\nSend us an enquiry for full details, itineraries, and pricing.",
    enq: true,
    ll: "Request Details →",
  },
  { id: "plan", label: "Plan my trip", res: "We'd love to help plan your dream trip! Our travel planners can design a bespoke itinerary just for you.", enq: true, ll: "Contact Our Planners →" },
  { id: "enquiry", label: "General enquiry", res: "For general enquiries, you can reach our concierge team:", enq: true, ll: "Send an Enquiry →" },
];

const WELCOME = "Hello! Welcome to Roamy Vibes. Where would you like to travel today?";

function CompassIcon({ size }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <circle cx="16" cy="16" r="13" stroke="#0A1A3A" strokeWidth="1.5" />
      <ellipse cx="16" cy="16" rx="13" ry="5" stroke="#0A1A3A" strokeWidth=".8" />
      <ellipse cx="16" cy="16" rx="5" ry="13" stroke="#0A1A3A" strokeWidth=".8" />
      <path d="M16 4l1.5 6L16 8.5 14.5 10Z" fill="#4FA8D8" />
      <g transform="translate(22 7) rotate(30)">
        <path d="M0 4 2 0l2 4-2-1Z" fill="#0A1A3A" />
        <path d="M-1 3l3-.5 3 .5-3 .5Z" fill="#4FA8D8" />
      </g>
    </svg>
  );
}

const emptyEnq = {
  name: "",
  email: "",
  mobile: "",
  destination: "",
  travel_date: "",
  people_count: 2,
  vacation_type: VAC[0],
  notes: "",
  consent: false,
  website: "",
};

export default function LandingPage() {
  const navigate = useNavigate();

  const [menuOpen, setMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState("#home");
  const [enqModal, setEnqModal] = useState({ open: false, dest: "" });
  const [destModal, setDestModal] = useState(null);

  const [enqForm, setEnqForm] = useState(emptyEnq);
  const [enqErrors, setEnqErrors] = useState({});
  const [enqBusy, setEnqBusy] = useState(false);
  const [enqDone, setEnqDone] = useState(false);
  const [enqApiError, setEnqApiError] = useState("");

  const [chatState, setChatState] = useState("closed"); // "closed" | "open" | "min"
  const [chatDot, setChatDot] = useState(true);
  const [chatMessages, setChatMessages] = useState([{ from: "bot", text: WELCOME, chips: true }]);
  const [chatInput, setChatInput] = useState("");
  const [chatTyping, setChatTyping] = useState(false);

  const pillRef = useRef(null);
  const heroWrapRef = useRef(null);
  const cloudRef = useRef(null);
  const mistRef = useRef(null);
  const wmRef = useRef(null);
  const tgRef = useRef(null);
  const miniRef = useRef(null);
  const ropeRef = useRef(null);
  const aboutRef = useRef(null);
  const flyLRef = useRef(null);
  const flyRRef = useRef(null);
  const destRef = useRef(null);
  const destGridRef = useRef(null);
  const whyRef = useRef(null);
  const contactRef = useRef(null);
  const chatMsgRef = useRef(null);
  const chatInputRef = useRef(null);

  // Close mobile menu when clicking outside .pill
  useEffect(() => {
    const onPointerDown = (e) => {
      if (pillRef.current && !pillRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, []);

  // Scroll animation loop, fly-ins, and scroll spy
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
    const seg = (p, a, b) => clamp((p - a) / (b - a), 0, 1);
    const pow2in = (t) => t * t;
    const pow3out = (t) => 1 - Math.pow(1 - t, 3);
    const io = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

    let cur = 0;
    let tgt = 0;
    let last = 0;
    let ropeLen = 90;
    let rafId = 0;
    let tick = false;

    const target = () => {
      const wrap = heroWrapRef.current;
      if (!wrap) return;
      const r = wrap.getBoundingClientRect();
      const max = r.height - window.innerHeight;
      tgt = max > 0 ? clamp(-r.top / max, 0, 1) : 0;
    };

    const draw = (p) => {
      const cloud = cloudRef.current;
      const mist = mistRef.current;
      const wm = wmRef.current;
      const tg = tgRef.current;
      const mini = miniRef.current;
      const rope = ropeRef.current;
      if (!cloud || !mist || !wm || !tg || !mini || !rope) return;

      const z = seg(p, 0.15, 0.55);
      const t = pow2in(seg(p, 0.15, 0.5));
      cloud.style.transform = `scale(${1.08 + 0.32 * z}) translateY(${-8 * z}%)`;
      wm.style.opacity = String(1 - t);
      wm.style.filter = `blur(${18 * t}px)`;
      wm.style.transform = `scale(${1 + 0.06 * t})`;
      tg.style.opacity = String(1 - t);
      tg.style.transform = `translateY(${-50 * t}px)`;

      let m = 0.85 * seg(p, 0.4, 0.7);
      if (p > 0.7) m = 0.85 + 0.15 * io(seg(p, 0.7, 1));
      mist.style.opacity = String(m);

      const l = pow3out(seg(p, 0.78, 1));
      mini.style.opacity = String(l);
      mini.style.transform = `scale(${0.9 + 0.1 * l})`;
      mini.style.pointerEvents = l > 0.5 ? "auto" : "none";

      const d = Math.abs(p - last);
      last = p;
      const tr = clamp(90 + d * 3500, 80, 135);
      ropeLen += (tr - ropeLen) * 0.1;
      rope.style.height = `${ropeLen}px`;
    };

    const loop = () => {
      cur += (tgt - cur) * 0.12;
      if (Math.abs(tgt - cur) < 0.0004) cur = tgt;
      draw(cur);
      rafId = requestAnimationFrame(loop);
    };

    if (!reduce) {
      target();
      draw(0);
      rafId = requestAnimationFrame(loop);
    } else if (mistRef.current) {
      mistRef.current.style.opacity = "0";
    }

    const fly = () => {
      if (reduce) return;
      const aSec = aboutRef.current;
      const fL = flyLRef.current;
      const fR = flyRRef.current;
      if (!aSec || !fL || !fR) return;
      const r = aSec.getBoundingClientRect();
      const h = window.innerHeight;
      const a = clamp((h * 0.8 - r.top) / (r.height + h * 0.5), 0, 1);
      const b = clamp((h * 0.75 - r.top) / (r.height + h * 0.5), 0, 1);
      fL.style.transform = `translateX(${-90 * (1 - a)}px)`;
      fL.style.opacity = String(0.6 + 0.4 * a);
      fR.style.transform = `translateX(${90 * (1 - b)}px)`;
      fR.style.opacity = String(0.6 + 0.4 * b);
    };

    const spy = () => {
      const y = window.innerHeight * 0.4;
      let next = "#home";
      const secs = [
        heroWrapRef.current,
        aboutRef.current,
        destRef.current,
        whyRef.current,
        contactRef.current,
      ];
      secs.forEach((s) => {
        if (s && s.getBoundingClientRect().top <= y) next = `#${s.id}`;
      });
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
        next = "#contact";
      }
      setActiveSection(next);
    };

    const onScroll = () => {
      target();
      if (!tick) {
        tick = true;
        requestAnimationFrame(() => {
          tick = false;
          fly();
          spy();
        });
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    onScroll();

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  // Body scroll lock for modals
  useEffect(() => {
    const anyOpen = enqModal.open || Boolean(destModal);
    document.body.style.overflow = anyOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [enqModal.open, destModal]);

  // Escape key closes modals or chat
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        if (enqModal.open) {
          setEnqModal({ open: false, dest: "" });
        } else if (destModal) {
          setDestModal(null);
        } else if (chatState === "open") {
          closeChat();
        }
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [enqModal.open, destModal, chatState]);

  // Auto-scroll chat log
  useEffect(() => {
    if (chatMsgRef.current) {
      chatMsgRef.current.scrollTop = chatMsgRef.current.scrollHeight;
    }
  }, [chatMessages, chatTyping]);

  const openEnquiry = (dest = "") => {
    setDestModal(null);
    setEnqForm({ ...emptyEnq, destination: dest });
    setEnqErrors({});
    setEnqDone(false);
    setEnqApiError("");
    setEnqModal({ open: true, dest });
  };

  const openDestById = (id) => {
    const found = DEST.find((d) => d.id === id);
    if (found) setDestModal(found);
  };

  const handleEnquirySubmit = async (e) => {
    e.preventDefault();
    if (enqForm.website) {
      setEnqDone(true);
      return;
    }
    const err = {};
    if (enqForm.name.trim().length < 2) err.name = "Please provide your full name (at least 2 characters).";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(enqForm.email.trim())) err.email = "Please provide a valid email address.";
    if (enqForm.mobile.replace(/\D/g, "").length < 7) err.mobile = "Please provide a valid phone or WhatsApp number.";
    if (!enqForm.consent) err.consent = "Please confirm consent to be contacted regarding this travel inquiry.";
    setEnqErrors(err);
    if (Object.keys(err).length) return;

    const payload = {
      name: enqForm.name.trim(),
      email: enqForm.email.trim() || null,
      mobile: enqForm.mobile.trim(),
      whatsapp: enqForm.mobile.trim(),
      destination: enqForm.destination.trim() || "Not specified",
      travel_date: enqForm.travel_date || null,
      people_count: Number(enqForm.people_count) || 1,
      vacation_type: enqForm.vacation_type,
      notes: enqForm.notes.trim(),
      source: "LANDING_PAGE",
      consent: true,
      utm: Object.fromEntries(new URLSearchParams(window.location.search)),
    };

    setEnqBusy(true);
    setEnqApiError("");
    try {
      await createLead(payload);
      setEnqDone(true);
    } catch (ex) {
      try {
        const offline = JSON.parse(localStorage.getItem("roamy_offline_leads") || "[]");
        offline.push({ ...payload, created_at: new Date().toISOString() });
        localStorage.setItem("roamy_offline_leads", JSON.stringify(offline));
      } catch {
        // ignore storage errors
      }
      setEnqApiError(errorMessage(ex));
    } finally {
      setEnqBusy(false);
    }
  };

  const openChat = () => {
    setChatState("open");
    setChatDot(false);
    setTimeout(() => chatInputRef.current?.focus(), 30);
  };

  const minChat = () => setChatState("min");

  const closeChat = () => {
    setChatState("closed");
    setChatMessages([{ from: "bot", text: WELCOME, chips: true }]);
    setChatInput("");
    setChatTyping(false);
  };

  const pickChip = (chip) => {
    if (chatTyping) return;
    setChatMessages((prev) => [
      ...prev.map((m) => ({ ...m, chips: false })),
      { from: "user", text: chip.label },
    ]);
    setChatTyping(true);
    setTimeout(() => {
      setChatTyping(false);
      setChatMessages((prev) => [
        ...prev,
        { from: "bot", text: chip.res, chip, chips: true },
      ]);
    }, 600 + Math.random() * 400);
  };

  const handleChatSubmit = (e) => {
    e.preventDefault();
    const t = chatInput.trim();
    if (!t || chatTyping) return;
    setChatInput("");
    setChatMessages((prev) => [
      ...prev.map((m) => ({ ...m, chips: false })),
      { from: "user", text: t },
    ]);
    setChatTyping(true);
    const lc = t.toLowerCase();
    const match = CHIPS.find(
      (c) => lc.includes(c.id) || lc.includes(c.label.toLowerCase().split(" ")[0])
    );
    setTimeout(() => {
      setChatTyping(false);
      setChatMessages((prev) => [
        ...prev,
        match
          ? { from: "bot", text: match.res, chip: match, chips: true }
          : {
              from: "bot",
              text: "I can't answer open questions yet. Try the options above, or message our travel team on WhatsApp.",
              chips: true,
            },
      ]);
    }, 700 + Math.random() * 500);
  };

  const waDigits = (WHATSAPP_NUMBER || "").replace(/\D/g, "");

  return (
    <div className="lp-root" id="top">
      <header className="gh">
        <div className="sp" />
        <nav className="pill" aria-label="Primary" ref={pillRef}>
          <div className="links">
            {NAV.map(([label, href]) => (
              <a
                key={href}
                className={`nl${activeSection === href ? " active" : ""}`}
                href={href}
                aria-current={activeSection === href ? "page" : undefined}
              >
                {label}
              </a>
            ))}
          </div>
          <button
            type="button"
            className="mbtn"
            aria-expanded={menuOpen}
            aria-controls="mdrop"
            aria-label="Site navigation"
            onClick={() => setMenuOpen((o) => !o)}
          >
            <span>Menu</span>
            <svg className="i" viewBox="0 0 24 24">
              <path d="m6 9 6 6 6-6" />
            </svg>
          </button>
          <div className={`mdrop${menuOpen ? " open" : ""}`} id="mdrop" role="menu">
            {NAV.map(([label, href]) => (
              <a
                key={href}
                className={`ml${activeSection === href ? " active" : ""}`}
                role="menuitem"
                href={href}
                aria-current={activeSection === href ? "page" : undefined}
                onClick={() => setMenuOpen(false)}
              >
                {label}
              </a>
            ))}
          </div>
        </nav>
        <div style={{ justifySelf: "end", display: "flex", alignItems: "center", gap: 8 }}>
          <button type="button" className="lbtn" aria-label="Register" onClick={() => navigate("/register")}>
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M19 8v6M16 11h6" />
            </svg>
            <span className="lbl">Register</span>
          </button>
          <button type="button" className="lbtn" onClick={() => navigate("/login")}>
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="8" r="4" />
              <path d="M5.5 21a7.5 7.5 0 0 1 13 0" />
            </svg>
            <span className="lbl">Login</span>
          </button>
        </div>
      </header>

      <main>
        {/* 1. Hero */}
        <div className="hero-wrap" id="home" ref={heroWrapRef}>
          <section className="hero" id="hero">
            <div className="stage">
              <img
                className="cloud"
                ref={cloudRef}
                src={CLOUD_B64}
                alt="Sunlit cumulus clouds above the horizon"
                decoding="async"
              />
              <div className="mist" ref={mistRef} />
              <div className="scrim" />
            </div>
            <div className="sky-a" aria-hidden="true">
              <div className="sky-l" ref={ropeRef} />
              <div className="sky-f">
                <svg viewBox="0 0 40 56" fill="none" style={{ width: "100%", height: "100%" }}>
                  <path d="M4 14C10 2 30 2 36 14 28 10 12 10 4 14Z" fill="#D9B76E" opacity=".95" />
                  <path d="M12 10C16 4 24 4 28 10" stroke="#1F4FD8" strokeWidth="1.5" />
                  <g stroke="#FAF6EE" strokeWidth=".8" opacity=".8">
                    <path d="M6 13 20 30M16 10l4 20M24 10l-4 20M34 13 20 30" />
                  </g>
                  <circle cx="20" cy="33" r="3.5" fill="#FAF6EE" />
                  <path d="M18 36h4l-1 8h-2Z" fill="#0A1A3A" />
                  <path d="M14 38l4-2-2 7M26 38l-4-2 2 7" stroke="#FAF6EE" strokeWidth="1.4" strokeLinecap="round" />
                  <path d="M19 44l-2 8M21 44l2 8" stroke="#0A1A3A" strokeWidth="1.6" strokeLinecap="round" />
                </svg>
              </div>
            </div>
            <div className="mini" ref={miniRef}>
              <a href="#home">Roamy Vibes</a>
              <span>THE WORLD IS YOURS</span>
            </div>
            <div className="hero-c">
              <div className="wm" ref={wmRef}>
                <h1>
                  Roamy
                  <br />
                  Vibes
                </h1>
              </div>
              <div className="tg" ref={tgRef}>
                <p className="t1">THE WORLD IS YOURS TO EXPLORE.</p>
                <p className="t2">Discover the beauty of the world, one unforgettable journey at a time.</p>
              </div>
            </div>
          </section>
        </div>

        {/* 2. About */}
        <section className="about" id="about" ref={aboutRef}>
          <div className="container">
            <div style={{ textAlign: "center", marginBottom: 32 }}>
              <span className="eyebrow" style={{ fontSize: ".88rem" }}>
                A New Standard In World Travel
              </span>
            </div>
            <h2 className="stmt">
              We curate journeys where <b style={{ color: "var(--royal)" }}>effortless elegance</b> meets{" "}
              <b style={{ color: "var(--gold)" }}>rare authenticity</b> — unlocking the world’s most{" "}
              <b style={{ color: "var(--sky)" }}>mesmerizing horizons</b> with intimate care.
            </h2>
            <div className="trio">
              <div className="card ph fly-l" ref={flyLRef}>
                <img
                  src="https://images.unsplash.com/photo-1530122037265-a5f1f91d3b99?auto=format&fit=crop&w=800&q=80"
                  alt="Swiss Alpine peak and reflection"
                  loading="lazy"
                />
                <div className="cap">
                  <small style={{ color: "var(--royal)" }}>Alpine Solitude</small>
                  <p>Matterhorn, Zermatt</p>
                </div>
              </div>
              <div style={{ padding: "0 16px", textAlign: "center" }}>
                <p style={{ fontSize: "1.05rem", lineHeight: 1.7, color: "var(--muted)", marginBottom: 24 }}>
                  No standardized templates. Whether traversing the silk waters of the Malabar coast or gazing across
                  Kyoto’s autumn bamboo groves, every itinerary is tailored around your personal rhythm.
                </p>
                <a href="#why-us" className="btn-navy">
                  <span>Read Our Story</span>
                  <svg className="i" viewBox="0 0 24 24" width="16" height="16">
                    <path d="M7 7h10v10M7 17 17 7" />
                  </svg>
                </a>
              </div>
              <div className="card ph fly-r" ref={flyRRef}>
                <img
                  src="https://images.unsplash.com/photo-1514282401047-d79a71a590e8?auto=format&fit=crop&w=800&q=80"
                  alt="Maldives overwater villas at sunset"
                  loading="lazy"
                />
                <div className="cap">
                  <small style={{ color: "var(--gold)" }}>Island Sanctuary</small>
                  <p>Baa Atoll, Maldives</p>
                </div>
              </div>
            </div>
            <div className="stats">
              <div className="bar" />
              <div className="g">
                <div>
                  <div className="n" style={{ color: "var(--royal)" }}>50+</div>
                  <p>Countries Explored</p>
                </div>
                <div>
                  <div className="n">12,000+</div>
                  <p>Happy Travellers</p>
                </div>
                <div>
                  <div className="n" style={{ color: "var(--gold)" }}>99.4%</div>
                  <p>Journey Satisfaction</p>
                </div>
                <div>
                  <div className="n" style={{ color: "var(--sky)" }}>24/7</div>
                  <p>Private Concierge</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3. Destinations */}
        <section className="dest" id="destinations" ref={destRef}>
          <div className="container">
            <div className="dh">
              <div>
                <span className="eyebrow">Curated World Portfolios</span>
                <h2>Travel Inspiration &amp; Popular Destinations</h2>
              </div>
              <button
                type="button"
                className="btn-cta"
                onClick={() => destGridRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })}
              >
                <span>Explore Destinations</span>
                <span className="ic">
                  <svg className="i" viewBox="0 0 24 24" width="16" height="16">
                    <circle cx="12" cy="12" r="10" />
                    <path d="m16.24 7.76-2.12 6.36-6.36 2.12 2.12-6.36Z" />
                  </svg>
                </span>
              </button>
            </div>
            <div className="dg" id="destGrid" ref={destGridRef}>
              {DEST.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  className="dc"
                  aria-haspopup="dialog"
                  onClick={() => setDestModal(d)}
                >
                  <div className="im">
                    <img
                      src={`https://images.unsplash.com/${d.img}?auto=format&fit=crop&w=1200&q=80`}
                      alt={d.name}
                      loading="lazy"
                    />
                    <span className="co">{d.country}</span>
                  </div>
                  <div className="bd">
                    <div>
                      <h3>{d.name}</h3>
                      <p className="tl">{d.tagline}</p>
                      <p className="dov">{d.ov.slice(0, 105)}...</p>
                    </div>
                    <div className="ft">
                      <span>
                        Best: <b>{d.season.split("(")[0]}</b>
                      </span>
                      <span className="go">
                        View Details{" "}
                        <svg className="i" viewBox="0 0 24 24" width="14" height="14">
                          <path d="M7 7h10v10M7 17 17 7" />
                        </svg>
                      </span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* 4. Why choose us */}
        <section className="why" id="why-us" ref={whyRef}>
          <div className="container">
            <div className="hd">
              <span className="eyebrow">The Roamy Vibes Difference</span>
              <h2>Why Discerning Explorers Travel With Us</h2>
            </div>
            <div className="pg">
              {PIL.map((p) => (
                <div key={p.title} className="pc">
                  <div className="ic">
                    <svg className="i" viewBox="0 0 24 24">
                      {p.icon}
                    </svg>
                  </div>
                  <h3>{p.title}</h3>
                  <p>{p.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 6. Final CTA */}
        <section className="cta-sec" id="contact" ref={contactRef}>
          <div className="container">
            <span className="eyebrow">Begin The Journey</span>
            <h2>YOUR NEXT ADVENTURE STARTS HERE.</h2>
            <p>
              Let our bespoke destination curators design an extraordinary worldwide escape tailored exclusively to your
              vision.
            </p>
            <button type="button" className="btn-navy" onClick={() => openEnquiry("")}>
              Plan Custom Trip
            </button>
          </div>
        </section>
      </main>

      <footer>
        <div className="container">
          <div className="fg">
            <div>
              <h3>Roamy Vibes</h3>
              <p className="tag">THE WORLD IS YOURS TO EXPLORE.</p>
              <p className="sm">
                Bespoke expeditions, small-group cultural journeys, and high-touch private travel planned with world
                experts.
              </p>
            </div>
            <div>
              <h4>Pages</h4>
              <ul>
                <li><a href="#home">Home</a></li>
                <li><a href="#destinations">Explore Destinations</a></li>
                <li><a href="#why-us">Curated Tour Packages</a></li>
                <li><a href="#about">About Us &amp; Philosophy</a></li>
                <li><a href="#contact">Contact &amp; Custom Plan</a></li>
              </ul>
            </div>
            <div>
              <h4>Inspirations</h4>
              <ul>
                {FINSP.map(([id, label]) => (
                  <li key={id}>
                    <a
                      href="#destinations"
                      onClick={(e) => {
                        e.preventDefault();
                        openDestById(id);
                      }}
                    >
                      {label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h4>Connect</h4>
              <p className="sm" style={{ marginBottom: 8 }}>
                <a href="mailto:aminoid@roamyvibes.com">aminoid@roamyvibes.com</a>
              </p>
              <p className="sm" style={{ marginBottom: 16 }}>
                <a href="tel:+918049001200">+91 (0) 80 4900 1200</a>
              </p>
              <div style={{ display: "flex", gap: 12, fontSize: ".88rem" }}>
                <button
                  type="button"
                  className="lk"
                  style={{ color: "var(--gold)", textDecoration: "none" }}
                  onClick={() => navigate("/login")}
                >
                  Guest Portal →
                </button>
                <button
                  type="button"
                  className="lk"
                  style={{ color: "rgba(250,246,238,.6)", textDecoration: "none" }}
                  onClick={() => navigate("/admin")}
                >
                  Staff CRM →
                </button>
              </div>
            </div>
          </div>
          <div className="fb">
            <p>© {new Date().getFullYear()} ROAMY VIBES. All rights reserved. English edition.</p>
            <p>Cartography by MapLibre GL JS &amp; Natural Earth. Photography via Wikimedia Commons &amp; Unsplash.</p>
          </div>
        </div>
      </footer>

      {/* Enquiry modal */}
      {enqModal.open && (
        <div
          className="ov open"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEnqModal({ open: false, dest: "" });
          }}
        >
          <div className="md wide" role="dialog" aria-modal="true" aria-labelledby="eh">
            <button
              className="x"
              type="button"
              aria-label="Close enquiry form"
              onClick={() => setEnqModal({ open: false, dest: "" })}
            >
              ✕
            </button>
            <h2 id="eh">Plan Your Custom Trip</h2>
            {enqDone ? (
              <div className="ok">
                <div className="ck">✓</div>
                <p style={{ fontWeight: 600, marginBottom: 8 }}>Thank you!</p>
                <p style={{ color: "rgba(10,26,58,.7)" }}>Our travel experts will contact you shortly.</p>
                <button
                  type="button"
                  className="btn-navy"
                  style={{ marginTop: 20 }}
                  onClick={() => setEnqModal({ open: false, dest: "" })}
                >
                  Close
                </button>
              </div>
            ) : (
              <form onSubmit={handleEnquirySubmit} noValidate>
                {enqApiError && (
                  <span className="er" role="alert" style={{ marginBottom: 12 }}>
                    {enqApiError}
                  </span>
                )}
                <input
                  className="hp"
                  name="website"
                  tabIndex={-1}
                  autoComplete="off"
                  aria-hidden="true"
                  value={enqForm.website}
                  onChange={(e) => setEnqForm({ ...enqForm, website: e.target.value })}
                />
                <div className="two">
                  <div className={`fl${enqErrors.name ? " bad" : ""}`}>
                    <label htmlFor="eN">Full name *</label>
                    <input
                      id="eN"
                      autoComplete="name"
                      value={enqForm.name}
                      onChange={(e) => setEnqForm({ ...enqForm, name: e.target.value })}
                    />
                    {enqErrors.name && (
                      <span className="er" role="alert">
                        {enqErrors.name}
                      </span>
                    )}
                  </div>
                  <div className={`fl${enqErrors.email ? " bad" : ""}`}>
                    <label htmlFor="eE">Email *</label>
                    <input
                      id="eE"
                      type="email"
                      autoComplete="email"
                      value={enqForm.email}
                      onChange={(e) => setEnqForm({ ...enqForm, email: e.target.value })}
                    />
                    {enqErrors.email && (
                      <span className="er" role="alert">
                        {enqErrors.email}
                      </span>
                    )}
                  </div>
                  <div className={`fl${enqErrors.mobile ? " bad" : ""}`}>
                    <label htmlFor="eP">Phone / WhatsApp *</label>
                    <input
                      id="eP"
                      type="tel"
                      autoComplete="tel"
                      placeholder="+91"
                      value={enqForm.mobile}
                      onChange={(e) => setEnqForm({ ...enqForm, mobile: e.target.value })}
                    />
                    {enqErrors.mobile && (
                      <span className="er" role="alert">
                        {enqErrors.mobile}
                      </span>
                    )}
                  </div>
                  <div className="fl">
                    <label htmlFor="eD">Destination</label>
                    <input
                      id="eD"
                      list="dl"
                      value={enqForm.destination}
                      onChange={(e) => setEnqForm({ ...enqForm, destination: e.target.value })}
                    />
                    <datalist id="dl">
                      {DEST.map((d) => (
                        <option key={d.id} value={d.name} />
                      ))}
                    </datalist>
                  </div>
                  <div className="fl">
                    <label htmlFor="eT">Travel month</label>
                    <input
                      id="eT"
                      type="month"
                      value={enqForm.travel_date}
                      onChange={(e) => setEnqForm({ ...enqForm, travel_date: e.target.value })}
                    />
                  </div>
                  <div className="fl">
                    <label htmlFor="eC">Number of travellers</label>
                    <input
                      id="eC"
                      type="number"
                      min="1"
                      value={enqForm.people_count}
                      onChange={(e) => setEnqForm({ ...enqForm, people_count: e.target.value })}
                    />
                  </div>
                </div>
                <div className="fl">
                  <label htmlFor="eV">Vacation type</label>
                  <select
                    id="eV"
                    value={enqForm.vacation_type}
                    onChange={(e) => setEnqForm({ ...enqForm, vacation_type: e.target.value })}
                  >
                    {VAC.map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                </div>
                <div className="fl">
                  <label htmlFor="eM">Message</label>
                  <textarea
                    id="eM"
                    placeholder="Tell us about your dream trip"
                    value={enqForm.notes}
                    onChange={(e) => setEnqForm({ ...enqForm, notes: e.target.value })}
                  />
                </div>
                <label className="chk">
                  <input
                    type="checkbox"
                    checked={enqForm.consent}
                    onChange={(e) => setEnqForm({ ...enqForm, consent: e.target.checked })}
                  />
                  <span>I agree to be contacted about my travel enquiry.</span>
                </label>
                {enqErrors.consent && (
                  <span className="er" role="alert" style={{ margin: "-10px 0 12px" }}>
                    {enqErrors.consent}
                  </span>
                )}
                <button className="sub" type="submit" disabled={enqBusy}>
                  {enqBusy ? "Sending..." : "Send Enquiry"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Destination modal */}
      {destModal && (
        <div
          className="ov open"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDestModal(null);
          }}
        >
          <div className="md wide dm" role="dialog" aria-modal="true" aria-labelledby="dh2">
            <button
              className="x"
              type="button"
              aria-label="Close destination details"
              style={{ zIndex: 2, background: "rgba(255,255,255,.85)" }}
              onClick={() => setDestModal(null)}
            >
              ✕
            </button>
            <div>
              <img
                src={`https://images.unsplash.com/${destModal.img}?auto=format&fit=crop&w=1200&q=80`}
                alt={destModal.name}
              />
              <h2 id="dh2">
                {destModal.name}, {destModal.country}
              </h2>
              <p className="tl">{destModal.tagline}</p>
              <p className="ov2">{destModal.ov}</p>
              <dl>
                <dt>Best season</dt>
                <dd>{destModal.season}</dd>
                <dt>Recommended</dt>
                <dd>{destModal.days}</dd>
                <dt>Budget tier</dt>
                <dd>{destModal.tier}</dd>
              </dl>
              <h4>Highlights</h4>
              <div className="tags">
                {destModal.hl.map((x) => (
                  <span key={x}>{x}</span>
                ))}
              </div>
              <h4>Activities</h4>
              <div className="tags">
                {destModal.ac.map((x) => (
                  <span key={x}>{x}</span>
                ))}
              </div>
              <p className="attr">Photo by {destModal.by} on Unsplash</p>
              <button
                type="button"
                className="btn-navy"
                onClick={() => openEnquiry(destModal.name)}
              >
                Plan a trip to {destModal.name}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Travel assistant */}
      <div className={`ta${chatState === "open" ? " open" : chatState === "min" ? " min" : ""}`} id="ta">
        <div className="tw" role="dialog" aria-labelledby="tt">
          <div className="th">
            <div className="av">
              <CompassIcon size={22} />
            </div>
            <div className="tt" id="tt">
              Roamy Vibes Travel Assistant
              <small>Preview assistant</small>
            </div>
            <button type="button" aria-label="Minimize chat" onClick={minChat}>
              ─
            </button>
            <button type="button" aria-label="Close chat" onClick={closeChat}>
              ✕
            </button>
          </div>
          <div className="tm" ref={chatMsgRef} role="log" aria-live="polite">
            {chatMessages.map((m, idx) => (
              <div key={idx}>
                <div className={`b${m.from === "user" ? " u" : ""}`}>
                  {m.text}
                  {m.chip?.link && (
                    <>
                      <br />
                      <a href={m.chip.link} onClick={minChat}>
                        {m.chip.ll}
                      </a>
                    </>
                  )}
                  {m.chip?.enq && (
                    <>
                      <br />
                      <button
                        type="button"
                        className="lk"
                        onClick={() => {
                          minChat();
                          openEnquiry("");
                        }}
                      >
                        {m.chip.ll}
                      </button>
                    </>
                  )}
                </div>
                {m.chips && (
                  <div className="chips">
                    {CHIPS.map((c) => (
                      <button key={c.id} type="button" onClick={() => pickChip(c)}>
                        {c.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {chatTyping && (
              <div className="dots">
                <i />
                <i />
                <i />
              </div>
            )}
          </div>
          {waDigits && (
            <a
              className="wa-bar"
              style={{ display: "flex" }}
              href={`https://wa.me/${waDigits}?text=${encodeURIComponent("Hi Roamy Vibes, I need help planning a trip.")}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="#25D366" aria-hidden="true">
                <path d="M12 0C5.373 0 0 5.373 0 12c0 2.1.55 4.1 1.5 5.8L0 24l6.4-1.7A12 12 0 0 0 12 24c6.627 0 12-5.373 12-12S18.627 0 12 0Zm5.5 14.4c-.3-.15-1.76-.87-2.03-.97s-.47-.15-.67.15-.77.97-.94 1.16-.35.22-.64.07a8.1 8.1 0 0 1-2.39-1.48 9 9 0 0 1-1.65-2.06c-.17-.3 0-.46.13-.6l.45-.52c.15-.17.2-.3.3-.5s.05-.37-.03-.52-.67-1.61-.92-2.2c-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.08-.79.37s-1.04 1.02-1.04 2.48 1.07 2.88 1.21 3.07 2.1 3.2 5.08 4.49c.71.3 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2-1.41s.25-1.29.17-1.41-.27-.2-.57-.35Z" />
              </svg>
              <span>Prefer WhatsApp? Chat with our travel team.</span>
            </a>
          )}
          <form className="tf" onSubmit={handleChatSubmit}>
            <input
              ref={chatInputRef}
              type="text"
              placeholder="Type your message..."
              maxLength={500}
              aria-label="Message"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
            />
            <button type="submit" aria-label="Send message" disabled={chatTyping || !chatInput.trim()}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                <path d="M2.01 21 23 12 2.01 3 2 10l15 2-15 2z" />
              </svg>
            </button>
          </form>
        </div>
        <button type="button" className="tmin" onClick={openChat}>
          <span>
            <CompassIcon size={18} />
          </span>
          <span>Travel Assistant</span>
          <span style={{ opacity: 0.5, fontSize: ".75rem" }}>▲</span>
        </button>
        <button type="button" className="tcb" aria-label="Open Roamy Vibes Travel Assistant" onClick={openChat}>
          <span>
            <CompassIcon size={28} />
          </span>
          {chatDot && <span className="dot" />}
        </button>
      </div>
    </div>
  );
}
