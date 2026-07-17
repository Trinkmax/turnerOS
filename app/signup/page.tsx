import type { Metadata } from "next";
import { SignupForm } from "@/components/auth/SignupForm";

export const metadata: Metadata = {
  title: "Creá tu turnero",
  description:
    "Creá el turnero de tu barbería en minutos: tu marca, tus horarios y reservas 24/7.",
};

export default function SignupPage() {
  return (
    <main className="relative min-h-[100dvh] overflow-hidden">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-80 opacity-50"
        style={{
          background:
            "radial-gradient(60% 60% at 50% 0%, rgba(200,200,210,0.07) 0%, transparent 70%)",
        }}
      />
      <SignupForm />
    </main>
  );
}
