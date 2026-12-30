/**
 * Static content for the Roamy Vibes Company / About page (/about).
 * Edit any section directly here — no backend or admin dependency required.
 */

export const COMPANY_IMAGES = {
  whoWeAre:
    "https://res.cloudinary.com/wmra6iks/image/upload/v1797837150/roamy-vibes/destinations/30c553ccab484f49be9f75e624fce029.jpg",
  curatedDestinations:
    "https://res.cloudinary.com/wmra6iks/image/upload/v1797837148/roamy-vibes/destinations/2c0f08cf0f2a4576b2870382f1165ca9.jpg",
  holidayPackages:
    "https://res.cloudinary.com/wmra6iks/image/upload/v1797252898/roamy-vibes/packages/package_6_bali-squad-adventure.jpg",
  groupDepartures:
    "https://res.cloudinary.com/wmra6iks/image/upload/v1797252894/roamy-vibes/packages/package_3_ladakh-adventure.jpg",
};

export const COMPANY_TABS = [
  { id: "about", label: "About Us" },
  { id: "history", label: "History" },
  { id: "awards", label: "Awards and Achievements" },
  { id: "media", label: "Media" },
  { id: "testimonials", label: "Testimonials" },
  { id: "careers", label: "Careers" },
  { id: "blogs", label: "Blogs" },
  { id: "faqs", label: "FAQs" },
];

export const HISTORY_MILESTONES = [
  {
    year: "2022",
    badge: "The Vision",
    title: "Reimagining Holiday Planning from Chennai",
    desc: "Founded with a simple goal: replace scattered spreadsheets and opaque travel quotes with transparent itineraries, upfront GST/TCS breakdowns, and dependable local support.",
  },
  {
    year: "2023",
    badge: "South India Launch",
    title: "Curated Domestic & Spiritual Circuits",
    desc: "Launched flagship itineraries across Kerala backwaters, Tamil Nadu temple heritage trails, Coorg, Ooty, and pan-India spiritual journeys backed by verified ground partners.",
  },
  {
    year: "2024",
    badge: "AI Travel Planner",
    title: "Instant AI Trip Discovery + Human Advisors",
    desc: "Introduced our Smart Holiday Planner and Callzenza AI Receptionist so travellers can compare destinations, durations, and fares in seconds before connecting with human planners.",
  },
  {
    year: "2025",
    badge: "Group Tours Growth",
    title: "Fixed-Date Group Departures & Multilingual Leaders",
    desc: "Expanded into scheduled group departures with live seat availability, 24-hour complimentary seat holds, and multilingual tour leaders across English, Tamil, Hindi, and Telugu.",
  },
  {
    year: "2026",
    badge: "Pan-India & Global",
    title: "18+ Signature Escapes Across India & Overseas",
    desc: "Serving honeymooners, families, friends, and spiritual groups across India, Bali, Maldives, Dubai, Thailand, and Europe with unified portal tracking and 24/7 on-trip care.",
  },
];

export const AWARDS_DATA = {
  metrics: [
    { value: "18+", label: "Curated Signature Packages", sub: "Domestic, International & Spiritual" },
    { value: "75+", label: "Destinations Mapped", sub: "Across India, Asia, Europe & Islands" },
    { value: "4.9★", label: "Average Guest Rating", sub: "Verified post-trip feedback" },
    { value: "24/7", label: "On-Trip Concierge Care", sub: "Dedicated human & AI assistance" },
  ],
  highlights: [
    {
      title: "100% Price Transparency Standard",
      issuer: "Roamy Vibes Guest Charter",
      year: "2025",
      desc: "Recognized by returning travellers for itemized twin/triple sharing fares, clear GST & TCS disclosures, and zero surprise add-ons at checkout.",
    },
    {
      title: "South India Heritage & Temple Trail Excellence",
      issuer: "Regional Hospitality Partner Network",
      year: "2025",
      desc: "Honored for seamless darshan logistics, vetted heritage stays, and dedicated senior-friendly pacing across Madurai, Rameswaram, Tirupati, and Kashi.",
    },
    {
      title: "AI-First Travel Concierge Innovation",
      issuer: "Travel Tech Showcase",
      year: "2026",
      desc: "Featured for combining real-time voice/chat AI discovery with human travel planners and instant WhatsApp itinerary sharing.",
    },
  ],
};

export const MEDIA_DATA = {
  pressItems: [
    {
      outlet: "South India Travel Chronicle",
      date: "November 2026",
      tag: "Feature Story",
      headline: "How Chennai-Born Roamy Vibes Blends AI Speed with Concierge Warmth",
      summary:
        "A closer look at how instant holiday matching and fixed-date group departures are removing friction for family and senior travellers across India.",
    },
    {
      outlet: "Digital Hospitality Review",
      date: "August 2026",
      tag: "Product Spotlight",
      headline: "Inside Callzenza AI: Instant Destination Discovery Without Losing the Human Touch",
      summary:
        "Roamy Vibes introduces voice-enabled trip assistance paired with live seat-hold reservations and transparent advance payment workflows.",
    },
    {
      outlet: "Wanderlust India Weekly",
      date: "May 2026",
      tag: "Destination Guide",
      headline: "Top Spiritual & Backwater Circuits Leading Domestic Holiday Demand in 2026",
      summary:
        "From Varanasi and Rishikesh to Alleppey and Munnar, curated multi-day itineraries continue to outperform DIY bookings for reliability.",
    },
  ],
  contactEmail: "press@roamyvibes.com",
};

export const TESTIMONIALS_DATA = [
  {
    name: "Priya & Karthik Raman",
    city: "Chennai, Tamil Nadu",
    category: "Honeymoon • Maldives",
    rating: 5,
    quote:
      "The Smart Holiday Planner narrowed down our Maldives water-villa options in under a minute, and our advisor customized every transfer seamlessly. Zero hidden charges.",
  },
  {
    name: "Suresh Subramanian",
    city: "Bengaluru, Karnataka",
    category: "Spiritual • Kashi & Varanasi",
    rating: 5,
    quote:
      "Booked our parents on the Kashi Spiritual Journey group departure. Tour leader Vikram Sethi handled every darshan and hotel check-in with genuine care.",
  },
  {
    name: "Ananya & Friends",
    city: "Hyderabad, Telangana",
    category: "Friends • Bali Squad",
    rating: 5,
    quote:
      "Having clear twin-sharing pricing and a 24-hour seat hold made it effortless for six of us to lock in our Bali dates without chasing each other.",
  },
  {
    name: "MeenakshiSundaram Family",
    city: "Coimbatore, Tamil Nadu",
    category: "Family • Kerala Backwaters",
    rating: 5,
    quote:
      "From Munnar tea estates to our Alleppey houseboat, every driver and stay was punctual and family-friendly. The live portal kept all vouchers in one place.",
  },
];

export const CAREERS_DATA = {
  culture: [
    {
      icon: "🧭",
      title: "Traveller-First Craft",
      desc: "Every feature and itinerary is designed to remove anxiety and bring clarity to real journeys.",
    },
    {
      icon: "⚡",
      title: "AI + Human Synergy",
      desc: "We build practical AI tools that empower travel experts rather than replacing genuine hospitality.",
    },
    {
      icon: "🌏",
      title: "Hybrid & Collaborative",
      desc: "Rooted in Chennai with flexible collaboration across product, engineering, and regional operations.",
    },
  ],
  roles: [
    {
      title: "Senior Travel Consultant",
      department: "Holiday Advisory",
      location: "Chennai / Hybrid",
      type: "Full-Time",
      summary: "Craft bespoke domestic and international itineraries, advise families and honeymooners, and coordinate partner confirmations.",
    },
    {
      title: "Full-Stack Developer (React & FastAPI)",
      department: "Product Engineering",
      location: "Chennai / Remote",
      type: "Full-Time",
      summary: "Build high-craft booking flows, real-time seat-hold engines, and admin tooling across React 18, FastAPI, and MySQL.",
    },
    {
      title: "AI & Product Intern",
      department: "AI Concierge",
      location: "Remote / Hybrid",
      type: "Internship",
      summary: "Improve destination recommendations, conversational concierge prompts, and travel knowledge-base quality.",
    },
    {
      title: "Certified Tour Leader",
      department: "Group Tours Operations",
      location: "Pan-India & International",
      type: "Contract / Batch-Based",
      summary: "Lead fixed-date group departures with warmth, safety awareness, and fluency in English plus regional Indian languages.",
    },
  ],
};

export const BLOGS_DATA = [
  {
    slug: "kerala-backwaters-first-timers-guide",
    category: "Domestic Escapes",
    readTime: "5 min read",
    title: "Kerala Backwaters & Munnar: The Complete First-Timer's Route",
    excerpt:
      "How to balance misty tea plantations in Munnar, wildlife in Thekkady, and a serene overnight houseboat in Alleppey across 5 relaxed days.",
    ctaTo: "/packages",
  },
  {
    slug: "south-india-temple-heritage-trail",
    category: "Spiritual & Culture",
    readTime: "6 min read",
    title: "Planning a Stress-Free South India Temple Heritage Trail",
    excerpt:
      "Best months, dress etiquette, darshan timing tips, and senior-friendly pacing for Madurai, Rameswaram, and Tirupati.",
    ctaTo: "/group-tours",
  },
  {
    slug: "bali-vs-maldives-best-time",
    category: "International",
    readTime: "4 min read",
    title: "Bali vs. Maldives: Choosing Your Ideal Island Escape by Season",
    excerpt:
      "Compare dry-season weather windows, villa vs. cultural resort experiences, and budget expectations for couples and friend groups.",
    ctaTo: "/destinations",
  },
];

export const FAQS_DATA = [
  {
    q: "How does Roamy Vibes' AI travel planner work with human experts?",
    a: "Our Smart Holiday Planner and Callzenza AI Receptionist help you narrow down destinations, durations, and transparent price ranges in seconds. Once you shortlist a package or submit an enquiry, a dedicated human travel advisor handles customisation, flights, special requests, and on-trip coordination.",
  },
  {
    q: "Can I customize hotels, meal plans, or departure cities in a package?",
    a: "Yes. Private holiday packages can be tailored around your preferred travel dates, departure city, room category, and pace. Click 'Enquire Now' on any package or reach out via our Contact page for a tailored quote.",
  },
  {
    q: "How do fixed-date Group Tour departures and seat holds work?",
    a: "Each Group Tour departure displays live remaining seats, confirmed departure cities, and the assigned Tour Leader. You can place a complimentary 24-hour seat hold or book directly with transparent advance payment options.",
  },
  {
    q: "Are GST, TCS, and advance payments clearly shown before I pay?",
    a: "Always. Every booking quote itemizes base per-person fares, applicable GST (and TCS for international packages), and the exact advance amount due now versus the balance payable prior to departure.",
  },
  {
    q: "What support do I receive while I am actually travelling?",
    a: "You receive 24/7 on-trip concierge assistance via WhatsApp and phone, plus direct coordination with your assigned Tour Leader on group departures and verified local ground partners on private holidays.",
  },
];
