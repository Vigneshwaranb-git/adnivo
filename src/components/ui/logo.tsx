export function LogoMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="currentColor" />
      <path d="M9 24 16 7l7 17h-4.2L16 16.9 13.2 24H9Z" fill="#fff" />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="inline-flex items-center gap-2 font-display text-lg font-bold tracking-[0.12em] text-navy">
      <LogoMark className="h-8 w-8 text-brand" />
      ADNIVO
    </span>
  );
}
