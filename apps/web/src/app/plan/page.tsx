"use client";

import { AppShell } from "@/components/app-shell";
import { RoadmapView } from "@/components/roadmap/roadmap-view";

export default function PlanPage() {
  return (
    <AppShell>
      <RoadmapView />
    </AppShell>
  );
}
