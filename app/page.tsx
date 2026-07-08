import { MarketingNav } from "@/components/marketing/MarketingNav";
import { Hero } from "@/components/marketing/Hero";
import { Features } from "@/components/marketing/Features";
import { HowItWorks } from "@/components/marketing/HowItWorks";
import { Pricing } from "@/components/marketing/Pricing";
import { MarketingFooter } from "@/components/marketing/MarketingFooter";

/**
 * turnerOS marketing landing — shown at turneros.net root. This is the product
 * sales page and, unlike the barber turneros, it wears the turnerOS brand.
 */
export default function LandingPage() {
  return (
    <main className="relative min-h-screen bg-bg">
      <MarketingNav />
      <Hero />
      <Features />
      <HowItWorks />
      <Pricing />
      <MarketingFooter />
    </main>
  );
}
