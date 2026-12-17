import HomeClient from "@/components/HomeClient";
import type { PricingStatus } from "@/lib/db";
import { PRICING_RULES } from "@/lib/trip-data";

export default function HomePage() {
  const initialPricing: PricingStatus = {
    originalPrice: PRICING_RULES.originalPrice,
    earlyBirdPrice: PRICING_RULES.earlyBirdPrice,
    regularOfferPrice: PRICING_RULES.regularOfferPrice,
    earlyBirdLimit: PRICING_RULES.earlyBirdLimit,
    confirmedSlots: 0,
    earlyBirdRemaining: PRICING_RULES.earlyBirdLimit,
    isEarlyBirdActive: true,
    currentUnitPrice: PRICING_RULES.earlyBirdPrice,
    saveAmount: PRICING_RULES.originalPrice - PRICING_RULES.earlyBirdPrice,
    activeTier: "early_bird",
    pendingCount: 0,
  };

  const upi = {
    pa: process.env.UPI_ID?.trim() || "rajan123444@ibl",
    pn: process.env.UPI_PAYEE_NAME?.trim() || "RAJNISH KUMAR",
  };

  return <HomeClient initialPricing={initialPricing} upi={upi} />;
}
