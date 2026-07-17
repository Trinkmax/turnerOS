import Image from "next/image";
import type { Metadata } from "next";
import { PLATFORM } from "@/lib/platform";
import { SignupForm } from "@/components/auth/SignupForm";

export const metadata: Metadata = {
  title: "Creá tu turnero",
  description:
    "Creá el turnero de tu barbería en minutos: tu marca, tus horarios y reservas 24/7.",
};

export default function SignupPage() {
  return (
    <main className="relative flex min-h-[100dvh] flex-col items-center justify-center px-6 py-12">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-80 opacity-50"
        style={{
          background:
            "radial-gradient(60% 60% at 50% 0%, rgba(200,200,210,0.07) 0%, transparent 70%)",
        }}
      />
      <div className="relative w-full max-w-md">
        <div className="mb-8 flex justify-center">
          <Image
            src={PLATFORM.logo}
            alt={PLATFORM.name}
            width={1079}
            height={188}
            priority
            className="h-7 w-auto opacity-90 invert"
          />
        </div>

        <SignupForm />
      </div>
    </main>
  );
}
