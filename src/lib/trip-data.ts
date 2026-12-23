export const PRICING_RULES = {
  originalPrice: 5000,
  earlyBirdPrice: 4199,
  regularOfferPrice: 4499,
  earlyBirdLimit: 50,
  earlyBirdUiOffset: 28,
} as const;

/** Compute UI display values for Early Bird slot progress, including baseline UI offset. */
export function getEarlyBirdDisplayStats(
  confirmedSlots: number,
  earlyBirdLimit: number
) {
  const limit = Math.max(1, earlyBirdLimit);
  const booked = Math.min(
    Math.max(0, confirmedSlots) + PRICING_RULES.earlyBirdUiOffset,
    limit
  );
  const remaining = Math.max(0, limit - booked);
  const progressPct = Math.min(100, Math.round((booked / limit) * 100));
  return { booked, remaining, progressPct };
}

export const TRIP_INFO = {
  brand: "TRIPSATHI",
  partnerBanner: "CONFIRMED GROUP DEPARTURE",
  tripName: "Manali – Kasol Special",
  dates: "22nd January – 26th January",
  duration: "4 Nights / 3 Days Sightseeing",
  departurePoint: "LPU",
  heroHeading: "Manali – Kasol Special",
  heroDescription:
    "Confirmed Group Departure from LPU! Experience snow-draped Solang Valley, Atal Tunnel & Sissu, vibrant Kasol cafés, sacred Manikaran hot springs, DJ & bonfire nights, plus a Special Jamming Night with Aryan Singh & Sumit Sharma.",
} as const;

export interface JammingArtist {
  name: string;
  handle: string;
  role: string;
  instagramUrl: string;
}

export const JAMMING_SPECIAL = {
  badge: "Special Jamming Night",
  title: "Live Jamming Session with Aryan Singh & Sumit Sharma",
  description:
    "Unwind under the Himalayan stars beside a roaring bonfire with live acoustic melodies, sing-alongs, and electric mountain vibes.",
  artists: [
    {
      name: "Aryan Singh",
      handle: "@iamaryanofficial___",
      role: "Featured Jamming Artist",
      instagramUrl:
        "https://www.instagram.com/iamaryanofficial___?jplx=NmM1YWp0bjZ0bmx2",
    },
    {
      name: "Sumit Sharma",
      handle: "@sumitshrma01",
      role: "Featured Jamming Artist",
      instagramUrl:
        "https://www.instagram.com/sumitshrma01?avpt=emZ6M202NWk3dmZ6",
    },
  ] as JammingArtist[],
} as const;

export const ENQUIRY_CONTACT = {
  phoneDisplay: "+91 6206153480",
  phoneHref: "tel:+916206153480",
  whatsappHref:
    "https://wa.me/916206153480?text=Hi%20Tripsathi%2C%20I%20have%20an%20enquiry%20regarding%20the%20Manali%20-%20Kasol%20Special%20Trip.",
  femalePhoneDisplay: "+91 63976 46597",
  femalePhoneHref: "tel:+916397646597",
  femaleWhatsappHref:
    "https://wa.me/916397646597?text=Hi%20Tripsathi%2C%20I%20have%20a%20female%20enquiry%20regarding%20the%20Manali%20-%20Kasol%20Special%20Trip.",
  email: "kumarbgsrajnish1@gmail.com",
  emailHref:
    "mailto:kumarbgsrajnish1@gmail.com?subject=Tripsathi%20Manali%20-%20Kasol%20Special%20Trip%20Enquiry",
} as const;

export interface ItineraryDay {
  day: string;
  date: string;
  title: string;
  points: string[];
  places?: { name: string; description: string }[];
  note?: string;
}

export const ITINERARY: ItineraryDay[] = [
  {
    day: "DAY 0",
    date: "22nd January",
    title: "Pickup From LPU",
    points: [
      "Evening Pickup From LPU.",
      "Overnight Journey To Manali with music, group introductions, and mountain road-trip vibes.",
    ],
    note: "Pickup Point: LPU • Carry warm layers and essentials for the overnight mountain journey.",
  },
  {
    day: "DAY 1",
    date: "23rd January",
    title: "Manali Arrival + Local Sightseeing",
    points: [
      "Reach Manali & Check-in To Hotel.",
      "Freshen Up + Breakfast.",
      "Explore local sightseeing, cafés & market vibes.",
      "Back To Hotel for Dinner & Overnight Stay In Manali.",
    ],
    places: [
      {
        name: "Mall Road",
        description:
          "Stroll through Manali's lively promenade, souvenir shops, and bustling mountain atmosphere.",
      },
      {
        name: "Hadimba Temple",
        description:
          "Visit the iconic ancient cedar-forest pagoda temple surrounded by towering deodars.",
      },
      {
        name: "Van Vihar & Tibetan Monastery",
        description:
          "Relax amidst peaceful woodland trails and serene Himalayan monastery architecture.",
      },
      {
        name: "Local Cafes & Market Vibes",
        description:
          "Hop across cozy cafés, sample local food, and soak in vibrant Old Manali vibes.",
      },
    ],
    note: "DJ Party + Bonfire Night & Dinner • Overnight Stay In Manali.",
  },
  {
    day: "DAY 2",
    date: "24th January",
    title: "Solang Valley / Atal Tunnel / Sissu",
    points: [
      "Breakfast At Hotel.",
      "Visit Anjani Mahadev, Solang Valley, Atal Tunnel & Sissu (Weather Permitting).",
      "DJ Party + Bonfire Celebration In The Evening 🔥",
      "Special Jamming Session with Aryan Singh & Sumit Sharma 🎸",
      "Overnight Stay In Manali.",
    ],
    places: [
      {
        name: "Anjani Mahadev",
        description:
          "Witness dramatic snowy mountain vistas at the revered high-altitude shrine.",
      },
      {
        name: "Solang Valley",
        description:
          "Enjoy panoramic snowscapes and optional adventure activities (on direct payment).",
      },
      {
        name: "Atal Tunnel & Sissu",
        description:
          "Drive through the iconic Himalayan engineering marvel into breathtaking Sissu Valley (weather permitting).",
      },
    ],
    note: "DJ Party + Bonfire Celebration + Special Jamming Night with Aryan Singh & Sumit Sharma • Overnight Stay In Manali.",
  },
  {
    day: "DAY 3",
    date: "25th January",
    title: "Explore Kasol & Depart",
    points: [
      "Breakfast At Hotel.",
      "Checkout From Hotel.",
      "Explore Kasol & Manikaran in scenic Parvati Valley.",
      "Return Journey Starts at Night.",
    ],
    places: [
      {
        name: "Kasol (Parvati Valley)",
        description:
          "Breathe in crisp pine air beside the emerald Parvati River and explore iconic riverside cafés.",
      },
      {
        name: "Manikaran Sahib",
        description:
          "Experience the sacred riverside Gurudwara and steaming natural geothermal hot springs.",
      },
    ],
    note: "Overnight return journey towards LPU after exploring Kasol & Manikaran.",
  },
  {
    day: "DAY 4",
    date: "26th January",
    title: "Arrival To LPU",
    points: [
      "Early Morning Arrival To LPU.",
      "End Of Trip With Beautiful Memories ❤️",
    ],
  },
];

export const TRIP_HIGHLIGHTS = [
  "Confirmed Group Departure",
  "Manali, Solang Valley, Atal Tunnel & Sissu",
  "Kasol Parvati Valley & Manikaran Hot Springs",
  "Special Jamming with Aryan Singh & Sumit Sharma",
  "Exciting Group Activities with Special Prizes to Winners",
  "4-Star Hotel Stay, DJ Party & Bonfire Both Days",
];

export const GROUP_ACTIVITIES_PLACEHOLDER = {
  badge: "Group Activities • Fun & Rewards",
  title: "Exciting Group Activities with Special Prizes to Winners",
  description:
    "Team ice-breakers, bonfire games, musical challenges & surprise competitions throughout the trip — special prizes await the winners!",
} as const;

export const INCLUSIONS = [
  "4 Star Hotel Stay (As Per Sharing)",
  "2 Breakfasts + 2 Dinners",
  "DJ Party Both Days",
  "Bonfire Night Both Days",
  "Complete Transportation",
];

export const INCLUSIONS_NOTE =
  "Note: Local Conveyance / Bike / Cab At Extra Cost";

export const EXCLUSIONS = [
  "Local Transport",
  "Lunch & Personal Expenses",
  "Adventure Activities (Paragliding, Skiing, Zipline, etc.)",
  "Entry Tickets / Heater Charges",
  "Anything Not Mentioned In Inclusions",
];

export const TERMS_AND_CONDITIONS = [
  "Hotel Rooms Subject To Availability At Time Of Booking",
  "Itinerary / Party Events Are Weather & Authority Dependent",
  "No Refund On Last Moment Cancellations",
  "Any Damage To Property During Trip Is Chargeable",
];

export interface GalleryItem {
  src: string;
  title: string;
  category: "destinations" | "stay";
  caption: string;
}

export const GALLERY_ITEMS: GalleryItem[] = [
  {
    src: "/images/kasol-parvati-valley.jpeg",
    title: "Kasol & Parvati River",
    category: "destinations",
    caption:
      "Turquoise Parvati River, pine-draped peaks, and cozy fairy-lit cafés in Kasol",
  },
  {
    src: "/images/manikaran-sahib.jpeg",
    title: "Manikaran Sahib & Hot Springs",
    category: "destinations",
    caption:
      "Sacred golden-domed Gurudwara beside steaming geothermal springs & rushing waters",
  },
  {
    src: "/images/kasol-cafes-bonfire.jpeg",
    title: "Kasol Cafés & Bonfire Vibes",
    category: "destinations",
    caption:
      "Warm mountain chai, glowing bonfires, and twilight acoustic vibes in Parvati Valley",
  },
  {
    src: "/images/atal-tunnel.jpeg",
    title: "Atal Tunnel, Rohtang",
    category: "destinations",
    caption: "Iconic snow-covered Himalayan gateway at Atal Tunnel",
  },
  {
    src: "/images/sissu-valley.jpeg",
    title: "Sissu Valley & Snow Peaks",
    category: "destinations",
    caption: "Crystal mountain river and snow-blanketed valley views",
  },
  {
    src: "/images/jogini-waterfall.jpeg",
    title: "Snow-Framed Himalayan Waterfall",
    category: "destinations",
    caption: "Scenic cascading cliffside waterfall framed by winter snow in Manali",
  },
  {
    src: "/images/hadimba-temple.jpeg",
    title: "Hadimba Devi Temple",
    category: "destinations",
    caption: "Ancient cedar forest temple dusted in winter snow",
  },
  {
    src: "/images/room-mountain-view.jpeg",
    title: "Snow Peak View Room",
    category: "stay",
    caption: "4-Star warm wooden interiors overlooking Himalayan snow peaks",
  },
  {
    src: "/images/room-attic.jpeg",
    title: "Alpine Attic Suite",
    category: "stay",
    caption: "Cozy pine-wood ceiling room with panoramic valley window",
  },
  {
    src: "/images/room-duplex.jpeg",
    title: "Wooden Loft Room",
    category: "stay",
    caption: "Spacious wooden-finish stay with seating lounge",
  },
  {
    src: "/images/room-roundbed.jpeg",
    title: "Deluxe Cabin Suite",
    category: "stay",
    caption: "Comfortable warm bedding and mountain views",
  },
  {
    src: "/images/room-crimson.jpeg",
    title: "Mountain View Bedroom",
    category: "stay",
    caption: "Heated cozy room with window views of snowy ridges",
  },
  {
    src: "/images/room-balcony.jpeg",
    title: "Balcony Pine Room",
    category: "stay",
    caption: "Natural timber room with balcony view",
  },
];

export const CONFIRMATION_LINES = [
  "Thank You for Choosing Tripsathi!",
  "Your Manali – Kasol Special registration has been submitted successfully.",
  "Your payment is currently pending verification. Our team will confirm your registration after checking your payment details.",
  "Get ready for an unforgettable mountain, bonfire, and jamming experience!",
];
