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
    <main className="relative flex min-h-[100dvh] flex-col items-center justify-center px-6 py-14">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-80 opacity-50"
        style={{
          background:
            "radial-gradient(60% 60% at 50% 0%, rgba(200,200,210,0.07) 0%, transparent 70%)",
        }}
      />
      <div className="relative w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center text-center">
          <Image
            src={PLATFORM.logo}
            alt={PLATFORM.name}
            width={1079}
            height={188}
            priority
            className="h-7 w-auto opacity-90 invert"
          />
          <h1 className="display mt-7 text-3xl text-ink">
            Creá tu turnero
          </h1>
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-muted">
            Tu barbería online: tu marca, tus horarios y reservas 24/7. Se
            configura en minutos.
          </p>
        </div>

        <div className="rounded-[2rem] border border-white/10 bg-white/[0.03] p-2">
          <div className="rounded-[1.5rem] border border-white/[0.06] bg-surface/80 p-6">
            <SignupForm />
          </div>
        </div>
      </div>
    </main>
  );
}
