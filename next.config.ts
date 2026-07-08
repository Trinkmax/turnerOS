import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  images: {
    // Vercel's on-demand image optimization is gated on this plan (returns 402),
    // which broke every next/image. Our assets are already sized appropriately,
    // so we serve them as-is straight from /public.
    unoptimized: true,
  },
};

export default nextConfig;
