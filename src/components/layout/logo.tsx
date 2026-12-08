import { cn } from "@/lib/utils";

/** Logo WinBus DZ : un bus stylisé dans un repère de localisation */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={cn("size-9", className)} aria-hidden>
      <defs>
        <linearGradient id="wb-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1d4ed8" />
          <stop offset="1" stopColor="#06b6d4" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="12" fill="url(#wb-g)" />
      <rect x="10" y="9" width="20" height="18" rx="4" fill="#fff" />
      <rect x="12.5" y="12" width="15" height="7" rx="1.5" fill="#1d4ed8" />
      <circle cx="14.5" cy="23" r="1.6" fill="#f59e0b" />
      <circle cx="25.5" cy="23" r="1.6" fill="#f59e0b" />
      <rect x="12" y="27" width="4" height="4" rx="1" fill="#fff" />
      <rect x="24" y="27" width="4" height="4" rx="1" fill="#fff" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("flex items-center gap-2 font-bold tracking-tight", className)}>
      <LogoMark />
      <span className="text-lg" dir="ltr">
        WinBus <span className="text-gradient">DZ</span>
      </span>
    </span>
  );
}
