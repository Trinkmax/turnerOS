import type { MetadataRoute } from "next";
import { PLATFORM } from "@/lib/platform";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${PLATFORM.name} — Turnos`,
    short_name: PLATFORM.name,
    description: "El turnero de tu barbería: tu marca, tus turnos, reservas 24/7.",
    start_url: "/",
    id: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#060606",
    theme_color: "#060606",
    lang: "es-AR",
    categories: ["lifestyle", "beauty", "business"],
    icons: [
      { src: "/tos-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/tos-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      {
        src: "/tos-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
