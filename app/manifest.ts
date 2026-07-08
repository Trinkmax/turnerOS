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
  };
}
