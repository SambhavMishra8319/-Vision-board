import Link from "next/link";
import { cn } from "cn";
import { APP_NAME } from "@/lib/constants";

export function Logo({ href = "/", className }: { href?: string; className?: string }) {
  return (
    <Link
      href={href}
      className={cn("font-heading inline-flex items-center gap-2.5 text-base font-bold tracking-tight", className)}
    >
      <svg viewBox="0 0 32 32" className="size-7" aria-hidden="true">
        <rect width="32" height="32" rx="9" className="fill-foreground" />
        <rect x="7" y="7" width="8" height="11" rx="4" className="fill-background" />
        <rect x="17" y="7" width="8" height="6" rx="2" className="fill-brand" />
        <rect x="17" y="15" width="8" height="10" rx="2" className="fill-background" />
        <rect x="7" y="20" width="8" height="5" rx="2" className="fill-brand" />
      </svg>
      {APP_NAME}
    </Link>
  );
}
