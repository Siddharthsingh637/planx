import type { Metadata } from "next";
import { HealthStatus } from "@/components/health-status";

export const metadata: Metadata = {
  title: "System Status",
  description: "Live connectivity check against the PlanX FastAPI /health endpoint.",
};

export default function StatusPage() {
  return <HealthStatus />;
}
