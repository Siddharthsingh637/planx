"use client";

import { use } from "react";
import { AppShell } from "@/components/app-shell";
import { RoadmapView } from "@/components/roadmap/roadmap-view";

export default function PlanDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  return (
    <AppShell>
      <RoadmapView planId={id} />
    </AppShell>
  );
}
