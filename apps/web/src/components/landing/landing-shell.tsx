"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { type CSSProperties, useCallback, useEffect, useState } from "react";
import { DarkFaqSection } from "@/components/landing/dark-faq";
import { FeaturedPlanStrips } from "@/components/landing/featured-plan-strips";
import { FloatingPillNav } from "@/components/landing/floating-pill-nav";
import { HeroCanvas } from "@/components/landing/hero-canvas";
import { InertiaGallery } from "@/components/landing/inertia-gallery";
import { OversizedFooter } from "@/components/landing/oversized-footer";
import { PinnedProcessSection } from "@/components/landing/pinned-process";
import { StatementAndFacts } from "@/components/landing/statement-and-facts";
import { TopicMarquee } from "@/components/landing/topic-marquee";

gsap.registerPlugin(ScrollTrigger);

export function LandingShell() {
  const [sceneDark, setSceneDark] = useState(false);

  const handleDarkChange = useCallback((dark: boolean) => {
    setSceneDark(dark);
  }, []);

  useEffect(() => {
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const lenis = new Lenis({
      duration: 1.05,
      smoothWheel: true,
    });

    lenis.on("scroll", ScrollTrigger.update);
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, []);

  const style: CSSProperties | undefined = sceneDark
    ? ({ "--scene-dark": "100%" } as CSSProperties)
    : undefined;

  return (
    <div className="px-scene min-h-screen" style={style}>
      <FloatingPillNav />
      <main>
        <HeroCanvas />
        <InertiaGallery />
        <StatementAndFacts />
        <TopicMarquee />
        <FeaturedPlanStrips />
        <PinnedProcessSection />
        <DarkFaqSection onDarkChange={handleDarkChange} />
      </main>
      <OversizedFooter />
    </div>
  );
}
