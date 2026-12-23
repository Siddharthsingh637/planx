import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@planx/ui", "@planx/types"],
};

export default nextConfig;
