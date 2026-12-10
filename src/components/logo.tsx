export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="flex items-center gap-3">
      <span className="flex size-10 items-center justify-center rounded-xl bg-accent/15 ring-1 ring-accent/40">
        <svg viewBox="0 0 24 24" className="size-6 text-accent" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden="true">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M10.3 4.3a1.7 1.7 0 0 1 3.4 0l.2 1.1a6.9 6.9 0 0 1 1.7.7l.9-.6a1.7 1.7 0 0 1 2.4 2.4l-.6.9c.3.5.5 1.1.7 1.7l1.1.2a1.7 1.7 0 0 1 0 3.4l-1.1.2a6.9 6.9 0 0 1-.7 1.7l.6.9a1.7 1.7 0 0 1-2.4 2.4l-.9-.6a6.9 6.9 0 0 1-1.7.7l-.2 1.1a1.7 1.7 0 0 1-3.4 0l-.2-1.1a6.9 6.9 0 0 1-1.7-.7l-.9.6a1.7 1.7 0 0 1-2.4-2.4l.6-.9a6.9 6.9 0 0 1-.7-1.7l-1.1-.2a1.7 1.7 0 0 1 0-3.4l1.1-.2c.2-.6.4-1.2.7-1.7l-.6-.9a1.7 1.7 0 0 1 2.4-2.4l.9.6a6.9 6.9 0 0 1 1.7-.7z"
          />
          <circle cx="12" cy="12" r="2.8" />
        </svg>
      </span>
      {!compact && (
        <span className="leading-tight">
          <span className="block font-display text-lg font-semibold text-white">
            Seguimiento <span className="text-accent">Taller</span>
          </span>
          <span className="block text-[10px] font-medium tracking-[0.18em] text-slate-400 uppercase">
            Diagnóstico y seguimiento
          </span>
        </span>
      )}
    </span>
  );
}
