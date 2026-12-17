import HomeClient from "@/components/HomeClient";
import { getPricingStatus } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const initialPricing = await getPricingStatus();
  const upi = {
    pa: process.env.UPI_ID?.trim() || "rajan123444@ibl",
    pn: process.env.UPI_PAYEE_NAME?.trim() || "RAJNISH KUMAR",
  };

  return <HomeClient initialPricing={initialPricing} upi={upi} />;
}
