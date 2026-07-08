import NextLink from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { ArrowRight } from "@/components/icons";

/**
 * Shared marketing primitives. Kept tiny and server-safe (no hooks) so the
 * landing sections can render on the server. CtaLink reproduces the reference
 * site's signature pill: an ink button with an arrow riding in a circular chip.
 */

function isInternal(href: string) {
  return href.startsWith("/") && !href.startsWith("//");
}

type CtaProps = {
  href: string;
  children: ReactNode;
  variant?: "primary" | "secondary";
  className?: string;
  icon?: ReactNode;
  newTab?: boolean;
};

export function CtaLink({
  href,
  children,
  variant = "primary",
  className = "",
  icon,
  newTab = false,
}: CtaProps) {
  const primary =
    "group inline-flex items-center justify-center gap-3 rounded-full bg-ink py-4 pl-7 pr-3 text-base font-semibold text-bg shadow-[0_10px_40px_-8px_rgba(0,0,0,0.7)] hover:shadow-[0_16px_50px_-8px_rgba(0,0,0,0.85)]";
  const secondary =
    "group inline-flex items-center justify-center gap-2.5 rounded-full border border-white/15 bg-white/[0.04] px-6 py-4 text-base font-medium text-ink backdrop-blur-sm hover:bg-white/[0.08]";

  const cls = cn("pressable", variant === "primary" ? primary : secondary, className);

  const inner = (
    <>
      {variant === "secondary" && icon}
      <span>{children}</span>
      {variant === "primary" && (
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-bg text-ink transition-transform duration-300 ease-[var(--ease-out)] group-hover:translate-x-1 group-hover:-translate-y-[1px]">
          {icon ?? <ArrowRight className="h-4 w-4" />}
        </span>
      )}
    </>
  );

  if (isInternal(href) && !newTab) {
    return (
      <NextLink href={href} className={cls}>
        {inner}
      </NextLink>
    );
  }
  return (
    <a
      href={href}
      className={cls}
      {...(newTab ? { target: "_blank", rel: "noopener noreferrer" } : {})}
    >
      {inner}
    </a>
  );
}

export function Eyebrow({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <span className={cn("eyebrow text-accent", className)}>{children}</span>;
}
