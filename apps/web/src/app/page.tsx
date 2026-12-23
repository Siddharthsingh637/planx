import { DarkFooter } from "@/components/landing/dark-footer";
import { DraggableGallerySection } from "@/components/landing/draggable-gallery";
import { FaqSection } from "@/components/landing/faq-section";
import { FeaturedPlansSection } from "@/components/landing/featured-plans";
import { FeaturesGridSection } from "@/components/landing/features-grid";
import { LandingHeader } from "@/components/landing/header";
import { HeroSection } from "@/components/landing/hero-section";
import { HowItWorksSection } from "@/components/landing/how-it-works";
import { LandingMotionShell } from "@/components/landing/landing-motion-shell";
import { StatementSection } from "@/components/landing/statement-section";
import { VoiceShowcaseSection } from "@/components/landing/voice-showcase";

export default function HomePage() {
  return (
    <LandingMotionShell>
      <LandingHeader />
      <main>
        <HeroSection />
        <DraggableGallerySection />
        <StatementSection />
        <HowItWorksSection />
        <VoiceShowcaseSection />
        <FeaturedPlansSection />
        <FeaturesGridSection />
        <FaqSection />
      </main>
      <DarkFooter />
    </LandingMotionShell>
  );
}
