// Clases de estilo reutilizables (para que todas las pantallas se vean iguales).

export const card = "rounded-2xl border border-line bg-panel shadow-[0_10px_40px_-20px_rgba(0,0,0,0.8)]";

export const cardHeader = "border-b border-line px-5 py-4";

export const cardTitle = "font-display text-sm font-semibold tracking-[0.12em] text-slate-100 uppercase";

export const cardSubtitle = "mt-0.5 text-xs text-slate-400";

export const label = "text-sm font-medium text-slate-300";

export const input =
  "min-h-12 w-full rounded-lg border border-line bg-panel-2 px-4 text-base text-slate-100 outline-none transition placeholder:text-slate-500 focus:border-accent focus:ring-2 focus:ring-accent/30 aria-[invalid=true]:border-red-500";

export const btnPrimary =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-accent px-5 font-semibold text-white shadow-[0_8px_24px_-8px_rgba(242,107,29,0.7)] transition hover:bg-accent-2 active:scale-[0.98] disabled:opacity-60";

export const btnGhost =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-lg border border-line bg-panel-2 px-5 font-medium text-slate-200 transition hover:border-slate-500 hover:bg-line active:scale-[0.98]";
