/**
 * Universal Category Configuration for Package Details (Phase 9).
 *
 * Maps normalized category slugs, subcategories, themes, and tags to
 * deduplicated UI metadata and section definitions.
 * Zero package-specific content is hardcoded here.
 */
export const PACKAGE_CATEGORY_CONFIG = {
  spiritual: {
    id: "spiritual",
    label: "Spiritual & Pilgrimage",
    placesIcon: "🛕",
    aliases: ["spiritual", "pilgrimage", "temple", "religious", "sacred", "divine"],
    section: {
      id: "section-spiritual",
      title: "Spiritual & Pilgrimage Insights",
      subtitle: "Sacred context and pilgrimage focus for this journey.",
      icon: "🕉️",
      accent: "gold",
    },
  },
  honeymoon: {
    id: "honeymoon",
    label: "Couple & Honeymoon",
    placesIcon: "💕",
    aliases: ["couple", "honeymoon", "romantic", "romance", "couple-honeymoon"],
    section: {
      id: "section-honeymoon",
      title: "Romantic & Couple Highlights",
      subtitle: "Curated experiences tailored for couples and honeymooners.",
      icon: "💑",
      accent: "coral",
    },
  },
  family: {
    id: "family",
    label: "Family Holiday",
    placesIcon: "👨‍👩‍👧‍👦",
    aliases: ["family", "family-holiday", "kids", "multigenerational"],
    section: {
      id: "section-family",
      title: "Family-Friendly Travel Experience",
      subtitle: "Comfort-paced itinerary designed for all age groups.",
      icon: "👨‍👩‍👧‍👦",
      accent: "teal",
    },
  },
  adventure: {
    id: "adventure",
    label: "Adventure & Expeditions",
    placesIcon: "🏔️",
    aliases: ["adventure", "domestic", "domestic-adventure", "trek", "trekking", "expedition", "friends", "friends-holiday"],
    section: {
      id: "section-adventure",
      title: "Adventure & Expedition Overview",
      subtitle: "Active route highlights and outdoor exploration details.",
      icon: "⛰️",
      accent: "teal",
    },
  },
  wildlife: {
    id: "wildlife",
    label: "Wildlife & Nature",
    placesIcon: "🌿",
    aliases: ["wildlife", "safari", "national-park", "nature", "eco"],
    section: {
      id: "section-wildlife",
      title: "Wildlife & Nature Focus",
      subtitle: "Natural habitats and outdoor discovery highlights.",
      icon: "🦁",
      accent: "emerald",
    },
  },
  beach: {
    id: "beach",
    label: "Beach & Island",
    placesIcon: "🏝️",
    aliases: ["beach", "island", "island-region", "coastal", "islands"],
    section: {
      id: "section-beach",
      title: "Beach & Island Experience",
      subtitle: "Coastal escapes and island-based itinerary highlights.",
      icon: "🏝️",
      accent: "teal",
    },
  },
  hill_station: {
    id: "hill_station",
    label: "Hill Station & Mountains",
    placesIcon: "⛰️",
    aliases: ["hill-station", "hill_station", "mountains", "valley", "alpine"],
    section: {
      id: "section-hill-station",
      title: "Mountain & Hill Station Highlights",
      subtitle: "Scenic viewpoints, valleys, and highland experiences.",
      icon: "🏔️",
      accent: "teal",
    },
  },
  heritage: {
    id: "heritage",
    label: "Heritage & Culture",
    placesIcon: "🏛️",
    aliases: ["heritage", "culture", "cultural", "historical", "monuments", "history"],
    section: {
      id: "section-heritage",
      title: "Heritage & Cultural Significance",
      subtitle: "Architectural landmarks and living cultural traditions.",
      icon: "🏛️",
      accent: "gold",
    },
  },
  international: {
    id: "international",
    label: "International Travel",
    placesIcon: "✈️",
    aliases: ["international", "global", "abroad", "overseas"],
    section: {
      id: "section-international",
      title: "International Travel Overview",
      subtitle: "Cross-border journey details and verified destination context.",
      icon: "🌍",
      accent: "navy",
    },
  },
  group_tours: {
    id: "group_tours",
    label: "Group Departures",
    placesIcon: "🧭",
    aliases: ["group", "group-tour", "group-tours", "fixed-departure"],
    section: {
      id: "section-group-tours",
      title: "Group Tour & Departure Highlights",
      subtitle: "Live scheduled departures and tour leadership availability.",
      icon: "🚌",
      accent: "teal",
    },
  },
};

export const DEFAULT_PLACES_ICON = "🧭";
