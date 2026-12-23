import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import type { ReactNode } from "react";
import { Providers } from "@/components/providers";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "PlanX — AI Study & Goal Planner",
    template: "%s — PlanX",
  },
  description:
    "Build structured day-wise study plans with AI, track daily progress, reschedule flexibly, and talk to your PlanX voice assistant.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable}`}
    >
      <body className="min-h-screen bg-[var(--bg-primary)] text-[var(--fg-primary)] font-sans antialiased selection:bg-[var(--accent-yellow)] selection:text-black">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
