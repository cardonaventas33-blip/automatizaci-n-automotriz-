"use client";

import { useState, useTransition } from "react";
import { btnGhost, btnPrimary, card, cardHeader, cardSubtitle, cardTitle, input, label } from "@/lib/ui";
import type { Worker } from "@/lib/workers";
import { createWash, saveCombo, setWasher, setWashStatus } from "./actions";

export type Combo = { id: string; name: string; description: string; price: number; active: boolean };
export type WashOrder = {
  id: string;
  placa: string;
  customer_name: string;
  whatsapp: string;
  combo_name: string;
  price: number;
  status: "en_espera" | "lavando" | "listo" | "entregado";
  note: string;
  created_at: string;
  washer_id: string | null;
};

const money = new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 });
const time = new Intl.DateTimeFormat("es-CO", { hour: "numeric", minute: "2-digit", timeZone: "America/Bogota" });

const STATUS: Record<WashOrder["status"], { label: string; chip: string; next?: WashOrder["status"]; nextLabel?: string }> = {
  en_espera: { label: "En espera", chip: "text-slate-300 ring-line", next: "lavando", nextLabel: "Empezar lavado" },
  lavando: { label: "Lavando", chip: "bg-sky-500/10 text-sky-300 ring-sky-400/40", next: "listo", nextLabel: "Marcar listo" },
  listo: { label: "Listo", chip: "bg-ok/10 text-ok ring-ok/40", next: "entregado", nextLabel: "Entregado" },
  entregado: { label: "Entregado", chip: "text-slate-500 ring-line" },
};

// ---------------- Formulario: nuevo lavado ----------------

export function WashForm({ combos, washers }: { combos: Combo[]; washers: Worker[] }) {
  const [comboId, setComboId] = useState<string | null>(null);
  const activeWashers = washers.filter((w) => w.active);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const [formKey, setFormKey] = useState(0);

  const submit = (fd: FormData) => {
    setMsg(null);
    start(async () => {
      const res = await createWash({
        placa: String(fd.get("placa") ?? ""),
        customerName: String(fd.get("customerName") ?? ""),
        whatsapp: String(fd.get("whatsapp") ?? ""),
        note: String(fd.get("note") ?? ""),
        comboId: comboId ?? "",
        washerId: String(fd.get("washerId") ?? "") || null,
      });
      if (res.ok) {
        setMsg({ ok: true, text: "Lavado registrado ✓" });
        setComboId(null);
        setFormKey((k) => k + 1);
      } else setMsg({ ok: false, text: res.error });
    });
  };

  return (
    <section className={card} aria-labelledby="nuevo-lavado">
      <div className={cardHeader}>
        <h2 id="nuevo-lavado" className={cardTitle}>Nuevo lavado</h2>
        <p className={cardSubtitle}>Placa, cliente y combo</p>
      </div>
      <form key={formKey} action={submit} className="flex flex-col gap-4 p-5">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="w-placa" className={label}>Placa</label>
          <input
            id="w-placa"
            name="placa"
            required
            autoComplete="off"
            placeholder="ABC123"
            className={`${input} uppercase tracking-[0.2em]`}
            maxLength={10}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="w-name" className={label}>Cliente (opcional)</label>
            <input id="w-name" name="customerName" placeholder="Nombre" className={input} maxLength={80} />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="w-wa" className={label}>WhatsApp (opcional)</label>
            <input id="w-wa" name="whatsapp" inputMode="tel" placeholder="300 123 4567" className={input} maxLength={20} />
          </div>
        </div>

        <fieldset className="flex flex-col gap-2">
          <legend className={`${label} mb-1.5`}>Combo</legend>
          {combos.length === 0 && (
            <p className="text-sm text-slate-400">No hay combos activos. El administrador puede crearlos abajo.</p>
          )}
          {combos.map((c) => {
            const on = comboId === c.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setComboId(c.id)}
                aria-pressed={on}
                className={`flex min-h-14 items-center gap-3 rounded-xl border px-4 py-3 text-left transition active:scale-[0.99] ${
                  on ? "border-accent bg-accent/10 ring-2 ring-accent/30" : "border-line bg-panel-2 hover:border-slate-500"
                }`}
              >
                <span
                  aria-hidden
                  className={`flex size-5 shrink-0 items-center justify-center rounded-full border-2 ${
                    on ? "border-accent" : "border-slate-500"
                  }`}
                >
                  {on && <span className="size-2.5 rounded-full bg-accent" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold text-ink break-words">{c.name}</span>
                  {c.description && <span className="block text-xs text-slate-400 break-words">{c.description}</span>}
                </span>
                <span className="shrink-0 font-display font-semibold text-ink tabular-nums">{money.format(c.price)}</span>
              </button>
            );
          })}
        </fieldset>

        {activeWashers.length > 0 && (
          <div className="flex flex-col gap-1.5">
            <label htmlFor="w-washer" className={label}>Lavador</label>
            <select id="w-washer" name="washerId" defaultValue="" className={input}>
              <option value="">🧽 Elegir después…</option>
              {activeWashers.map((w) => (
                <option key={w.id} value={w.id}>{w.name}</option>
              ))}
            </select>
          </div>
        )}

        <div className="flex flex-col gap-1.5">
          <label htmlFor="w-note" className={label}>Nota (opcional)</label>
          <input id="w-note" name="note" placeholder="Ej. tiene mucho barro" className={input} maxLength={200} />
        </div>

        <button type="submit" disabled={pending || !comboId} className={btnPrimary}>
          {pending ? "Guardando…" : comboId ? `Registrar lavado · ${money.format(combos.find((c) => c.id === comboId)?.price ?? 0)}` : "Elige un combo"}
        </button>
        <p aria-live="polite" className={`min-h-5 text-sm ${msg?.ok ? "text-ok" : "text-red-400"}`}>{msg?.text}</p>
      </form>
    </section>
  );
}

// ---------------- Lista del día ----------------

export function WashList({ orders, since, washers }: { orders: WashOrder[]; since: string; washers: Worker[] }) {
  const activeWashers = washers.filter((w) => w.active);
  const washerName = (id: string | null) => washers.find((w) => w.id === id)?.name;
  const [pending, start] = useTransition();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const today = orders.filter((o) => o.created_at >= since);
  const total = today.reduce((s, o) => s + o.price, 0);
  const active = orders.filter((o) => o.status !== "entregado");
  const done = orders.filter((o) => o.status === "entregado");

  const move = (id: string, status: WashOrder["status"]) => {
    setBusy(id);
    setError(null);
    start(async () => {
      const res = await setWashStatus({ id, status });
      if (!res.ok) setError(res.error);
      setBusy(null);
    });
  };

  const assign = (id: string, washerId: string) => {
    setBusy(id);
    setError(null);
    start(async () => {
      const res = await setWasher({ id, washerId: washerId || null });
      if (!res.ok) setError(res.error);
      setBusy(null);
    });
  };

  const row = (o: WashOrder) => {
    const st = STATUS[o.status];
    const wa =
      o.whatsapp && o.status === "listo"
        ? `https://wa.me/${o.whatsapp}?text=${encodeURIComponent(
            `Hola${o.customer_name ? " " + o.customer_name.split(" ")[0] : ""} 👋, tu vehículo de placa ${o.placa} ya está listo (${o.combo_name}). Total: ${money.format(o.price)}. ¡Te esperamos!`,
          )}`
        : null;
    return (
      <li key={o.id} className="flex flex-col gap-3 rounded-xl border border-line bg-panel-2 p-4">
        <div className="flex items-center gap-3">
          <span className="rounded-md bg-bg px-2 py-1 font-display text-base font-semibold tracking-[0.15em] text-ink ring-1 ring-line">
            {o.placa}
          </span>
          <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ${st.chip}`}>{st.label}</span>
          <span className="ml-auto font-display font-semibold text-ink tabular-nums">{money.format(o.price)}</span>
        </div>
        <div className="min-w-0">
          <p className="font-medium text-ink break-words">{o.combo_name}</p>
          <p className="text-xs text-slate-400 break-words">
            {o.customer_name || "Sin nombre"} · {time.format(new Date(o.created_at))}
            {o.note && ` · ${o.note}`}
          </p>
        </div>
        {/* Quién lava: se puede cambiar hasta que se entrega. */}
        {o.status === "entregado" ? (
          washerName(o.washer_id) && <p className="text-xs text-slate-400">🧽 Lavó: {washerName(o.washer_id)}</p>
        ) : (
          (activeWashers.length > 0 || o.washer_id) && (
            <div className="flex items-center gap-2">
              <label htmlFor={`lav-${o.id}`} className="shrink-0 text-xs text-slate-400">🧽 Lavador</label>
              <select
                id={`lav-${o.id}`}
                value={o.washer_id ?? ""}
                disabled={pending && busy === o.id}
                onChange={(e) => assign(o.id, e.target.value)}
                className="min-h-11 min-w-0 flex-1 rounded-lg border border-line bg-panel px-3 text-sm text-slate-100 outline-none focus:border-accent"
              >
                <option value="">Elegir…</option>
                {washers
                  .filter((w) => w.active || w.id === o.washer_id)
                  .map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name}
                    </option>
                  ))}
              </select>
            </div>
          )
        )}
        {(st.next || wa) && (
          <div className="flex flex-wrap gap-2">
            {st.next && (
              <button
                type="button"
                disabled={pending && busy === o.id}
                onClick={() => move(o.id, st.next!)}
                className={`${o.status === "listo" ? btnGhost : btnPrimary} min-h-11 flex-1 text-sm`}
              >
                {pending && busy === o.id ? "Guardando…" : st.nextLabel}
              </button>
            )}
            {wa && (
              <a
                href={wa}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-[#25D366] px-4 text-sm font-semibold text-white transition hover:brightness-105"
              >
                Avisar por WhatsApp
              </a>
            )}
          </div>
        )}
      </li>
    );
  };

  return (
    <section className={card} aria-labelledby="lavados-hoy">
      <div className={`${cardHeader} flex flex-wrap items-end justify-between gap-3`}>
        <div>
          <h2 id="lavados-hoy" className={cardTitle}>Lavados de hoy</h2>
          <p className={cardSubtitle}>
            {today.length} lavado(s) hoy · {active.length} en proceso
          </p>
        </div>
        <div className="text-right">
          <p className="text-xs text-slate-400">Total del día</p>
          <p className="font-display text-2xl font-semibold text-ok tabular-nums">{money.format(total)}</p>
        </div>
      </div>
      <div className="flex flex-col gap-4 p-5">
        {error && <p className="text-sm text-red-400" role="alert">{error}</p>}
        {orders.length === 0 ? (
          <p className="text-sm text-slate-400">Todavía no hay lavados hoy. Registra el primero con el formulario.</p>
        ) : (
          <>
            {active.length > 0 && <ul className="flex flex-col gap-3">{active.map(row)}</ul>}
            {done.length > 0 && (
              <details className="group">
                <summary className="flex min-h-11 cursor-pointer items-center text-sm font-medium text-slate-300">
                  Entregados ({done.length})
                </summary>
                <ul className="mt-2 flex flex-col gap-3">{done.map(row)}</ul>
              </details>
            )}
          </>
        )}
      </div>
    </section>
  );
}

// ---------------- Combos (solo admin) ----------------

export function CombosEditor({ combos }: { combos: Combo[] }) {
  return (
    <section className={card} aria-labelledby="combos-admin">
      <div className={cardHeader}>
        <h2 id="combos-admin" className={cardTitle}>Combos y precios</h2>
        <p className={cardSubtitle}>Solo el administrador ve esto. Los cambios no alteran lavados ya registrados.</p>
      </div>
      <ul className="flex flex-col gap-3 p-5">
        {combos.map((c) => (
          <ComboRow key={c.id} combo={c} />
        ))}
        <ComboRow />
      </ul>
    </section>
  );
}

function ComboRow({ combo }: { combo?: Combo }) {
  const isNew = !combo;
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  const submit = (fd: FormData) => {
    setMsg(null);
    start(async () => {
      const res = await saveCombo({
        id: combo?.id,
        name: String(fd.get("name") ?? ""),
        description: String(fd.get("description") ?? ""),
        price: String(fd.get("price") ?? "").replace(/\D/g, ""),
        active: fd.get("active") === "on",
      });
      if (res.ok) {
        setMsg({ ok: true, text: isNew ? "Combo creado ✓" : "Guardado ✓" });
        setOpen(false);
      } else setMsg({ ok: false, text: res.error });
    });
  };

  if (!open) {
    return (
      <li>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className={`flex min-h-12 w-full items-center gap-3 rounded-xl border px-4 py-2 text-left transition hover:border-slate-500 ${
            isNew ? "border-dashed border-line text-slate-300" : "border-line bg-panel-2"
          }`}
        >
          {isNew ? (
            <span className="font-medium">+ Agregar combo</span>
          ) : (
            <>
              <span className="min-w-0 flex-1">
                <span className={`block font-medium break-words ${combo.active ? "text-ink" : "text-slate-500 line-through"}`}>
                  {combo.name}
                </span>
                <span className="block text-xs text-slate-400 break-words">
                  {combo.description || "Sin descripción"}
                  {!combo.active && " · Oculto"}
                </span>
              </span>
              <span className="shrink-0 tabular-nums text-ink">{money.format(combo.price)}</span>
              <span className="shrink-0 text-xs text-accent">Editar</span>
            </>
          )}
        </button>
        {msg?.ok && <p className="mt-1 text-xs text-ok">{msg.text}</p>}
      </li>
    );
  }

  return (
    <li className="rounded-xl border border-accent/50 bg-panel-2 p-4">
      <form action={submit} className="flex flex-col gap-3">
        <div className="flex flex-col gap-1.5">
          <label className={label} htmlFor={`c-name-${combo?.id ?? "new"}`}>Nombre</label>
          <input id={`c-name-${combo?.id ?? "new"}`} name="name" required defaultValue={combo?.name} placeholder="Ej. Combo 3" className={input} maxLength={60} />
        </div>
        <div className="flex flex-col gap-1.5">
          <label className={label} htmlFor={`c-desc-${combo?.id ?? "new"}`}>Qué incluye</label>
          <input id={`c-desc-${combo?.id ?? "new"}`} name="description" defaultValue={combo?.description} placeholder="Ej. Lavada, brillada y aspirada" className={input} maxLength={200} />
        </div>
        <div className="flex flex-col gap-1.5">
          <label className={label} htmlFor={`c-price-${combo?.id ?? "new"}`}>Precio (pesos)</label>
          <input id={`c-price-${combo?.id ?? "new"}`} name="price" required inputMode="numeric" defaultValue={combo?.price} placeholder="50000" className={input} maxLength={12} />
        </div>
        <label className="flex min-h-11 items-center gap-3 text-sm text-slate-300">
          <input type="checkbox" name="active" defaultChecked={combo?.active ?? true} className="size-5 accent-[var(--color-accent)]" />
          Disponible para elegir (desmárcalo para ocultarlo)
        </label>
        <div className="flex gap-2">
          <button type="submit" disabled={pending} className={`${btnPrimary} flex-1`}>
            {pending ? "Guardando…" : "Guardar"}
          </button>
          <button type="button" onClick={() => { setOpen(false); setMsg(null); }} className={btnGhost}>
            Cancelar
          </button>
        </div>
        {msg && !msg.ok && <p className="text-sm text-red-400" role="alert">{msg.text}</p>}
      </form>
    </li>
  );
}
