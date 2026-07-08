import type { Metadata, Viewport } from "next";
import { Jost, Manrope } from "next/font/google";
import { PLATFORM } from "@/lib/platform";
import "./globals.css";

const jost = Jost({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  variable: "--font-jost",
  display: "swap",
});

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-manrope",
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: `${PLATFORM.name} — El turnero de tu barbería`,
    template: `%s · ${PLATFORM.name}`,
  },
  description:
    "Tu propio sistema de turnos online: tu marca, tus fotos, tus horarios y reservas 24/7. Creá el turnero de tu barbería en minutos.",
  applicationName: PLATFORM.name,
  authors: [{ name: PLATFORM.name }],
  openGraph: {
    type: "website",
    locale: "es_AR",
    siteName: PLATFORM.name,
    title: `${PLATFORM.name} — El turnero de tu barbería`,
    description: "Tu marca, tus turnos, reservas 24/7. Creá tu turnero en minutos.",
  },
  twitter: {
    card: "summary_large_image",
    title: `${PLATFORM.name} — El turnero de tu barbería`,
    description: "Tu marca, tus turnos, reservas 24/7.",
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#060606",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es-AR" className={`${jost.variable} ${manrope.variable}`}>
      <body className="grain antialiased">{children}</body>
    </html>
  );
}
