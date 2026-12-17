export const PRICING_RULES = {
  originalPrice: 5000,
  earlyBirdPrice: 3999,
  regularOfferPrice: 4200,
  earlyBirdLimit: 50,
  earlyBirdUiOffset: 17,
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
  brand: "SAFARNAMA",
  tripName: "Manali Winter Trip",
  dates: "22nd January – 25th January",
  duration: "3 Nights / 2 Days of Sightseeing",
  departurePoint: "LPU, Jalandhar",
  heroHeading: "Escape to the Mountains with Safarnama",
  heroDescription:
    "Get ready for an unforgettable journey filled with breathtaking mountain views, snow adventures, scenic landscapes, music, bonfire and lots of beautiful memories!",
} as const;

export const ENQUIRY_CONTACT = {
  phoneDisplay: "+91 6206153480",
  phoneHref: "tel:+916206153480",
  whatsappHref:
    "https://wa.me/916206153480?text=Hi%20Safarnama%2C%20I%20have%20an%20enquiry%20regarding%20the%20Manali%20Winter%20Trip.",
  email: "kumarbgsrajnish1@gmail.com",
  emailHref: "mailto:kumarbgsrajnish1@gmail.com?subject=Safarnama%20Manali%20Trip%20Enquiry",
} as const;

export interface ItineraryDay {
  day: string;
  date: string;
  title: string;
  timing: string;
  points: string[];
  places?: { name: string; description: string }[];
  note?: string;
}

export const ITINERARY: ItineraryDay[] = [
  {
    day: "DAY 1",
    date: "22nd January",
    title: "Departure Towards Manali",
    timing: "Departure Time: 7:00 PM",
    points: [
      "Assemble at LPU, Jalandhar.",
      "Board the vehicle and begin our overnight journey towards Manali.",
      "Enjoy music, fun and an exciting road trip with friends.",
      "A few stops will be provided on the way for washroom breaks and refreshments.",
    ],
    note: "Note: Expenses for refreshments and personal purchases during the journey are not included in the package.",
  },
  {
    day: "DAY 2",
    date: "23rd January",
    title: "Manali Sightseeing & Adventure",
    timing: "Arrival Time: 8:00–9:00 AM",
    points: [
      "Reach Manali and check in at the hotel.",
      "Freshen up and enjoy a delicious breakfast.",
      "Get ready for an exciting day of sightseeing!",
    ],
    places: [
      {
        name: "Solang Valley",
        description: "Enjoy breathtaking mountain views and exciting snow activities.",
      },
      {
        name: "Atal Tunnel",
        description: "Experience the iconic engineering marvel surrounded by beautiful Himalayan landscapes.",
      },
      {
        name: "Sissu Valley",
        description: "Explore stunning snow-covered mountains and picturesque scenery.",
      },
      {
        name: "Mall Road",
        description: "Enjoy shopping, local cafés and the lively atmosphere of Manali.",
      },
    ],
    note: "Return to the hotel around 8:00–9:00 PM • Delicious Dinner • Bonfire & Music • Overnight stay at the hotel in Manali.",
  },
  {
    day: "DAY 3",
    date: "24th January",
    title: "Local Sightseeing & Return Journey",
    timing: "Return Journey: 4:00–5:00 PM",
    points: [
      "Wake up in the beautiful mountains of Manali.",
      "Enjoy a delicious breakfast at the hotel.",
      "Freshen up, pack your bags and proceed with checkout.",
    ],
    places: [
      {
        name: "Hadimba Devi Temple",
        description: "Visit the famous ancient temple surrounded by beautiful cedar forests.",
      },
      {
        name: "Jogini Waterfall Trek",
        description: "Enjoy a refreshing trek amidst nature and breathtaking mountain views.",
      },
    ],
    note: "After completing sightseeing, begin our return journey towards Jalandhar with music, laughter and unforgettable memories.",
  },
  {
    day: "DAY 4",
    date: "25th January",
    title: "Arrival at Jalandhar",
    timing: "Arrival Time: 3:00–4:00 AM",
    points: [
      "Reach back safely at LPU, Jalandhar.",
      "End the journey with lots of beautiful memories, new experiences and unforgettable moments!",
    ],
  },
];

export const TRIP_HIGHLIGHTS = [
  "Overnight road journey",
  "Snow-covered mountains and adventure",
  "Manali's famous sightseeing attractions",
  "Bonfire, music and delicious dinner",
  "Fun, laughter and unforgettable memories with friends",
];

export const INCLUSIONS = [
  "Round-trip overnight vehicle travel (LPU, Jalandhar ↔ Manali)",
  "Hotel stay in Manali (Day 2 check-in to Day 3 checkout)",
  "Day 2 Breakfast & Dinner at the hotel",
  "Day 3 Breakfast at the hotel",
  "Bonfire & music night on Day 2",
  "Sightseeing visits: Solang Valley, Atal Tunnel, Sissu Valley, Mall Road, Hadimba Devi Temple & Jogini Waterfall Trek",
];

export const EXCLUSIONS = [
  "Refreshments and personal purchases during the road journey (explicitly excluded)",
  "Lunches and personal café/shopping expenses on Mall Road",
  "Optional snow adventure activities or gear rentals at Solang Valley",
  "Any personal expenses or items not mentioned in the confirmed inclusions",
];

export interface GalleryItem {
  src: string;
  title: string;
  category: "destinations" | "stay";
  caption: string;
}

export const GALLERY_ITEMS: GalleryItem[] = [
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
    src: "/images/hadimba-temple.jpeg",
    title: "Hadimba Devi Temple",
    category: "destinations",
    caption: "Ancient cedar forest temple dusted in winter snow",
  },
  {
    src: "/images/jogini-waterfall.jpeg",
    title: "Jogini Waterfall Trek",
    category: "destinations",
    caption: "Scenic snowy cliff waterfall along the Jogini trail",
  },
  {
    src: "/images/room-mountain-view.jpeg",
    title: "Snow Peak View Room",
    category: "stay",
    caption: "Warm wooden interiors overlooking Himalayan snow peaks",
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
  "Thank You for Choosing Safarnama!",
  "Your Manali Winter Trip registration has been submitted successfully.",
  "Your payment is currently pending verification. Our team will confirm your registration after checking your payment details.",
  "Get ready for an unforgettable mountain experience!",
];
