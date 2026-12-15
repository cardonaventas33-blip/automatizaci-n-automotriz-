"use client";

import Link from "next/link";
import { useActionState, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { CarViewer } from "@/components/car3d/car-viewer";
import { BODY_TYPES, isValidPlaca, normalizePlaca } from "@/lib/normalize";
import { PlateScanner } from "./plate-scanner";
import { COMPONENTS, type OrderItem } from "@/lib/services";
import { btnGhost, btnPrimary, card, cardHeader, cardSubtitle, cardTitle, input, label } from "@/lib/ui";
import {
  createReception,
  lookupPlaca,
  openExistingVehicle,
  type PlacaMatch,
  type ReceptionState,
} from "./actions";

const initialState: ReceptionState = {};

function parseSavedItems(raw?: string): OrderItem[] {
  try {
    const list = JSON.parse(raw ?? "[]");
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export function ReceptionForm() {
  const [state, formAction, saving] = useActionState(createReception, initialState);
  const [placa, setPlaca] = useState(state.values?.placa ?? "");
  const [match, setMatch] = useState<PlacaMatch | null>(null);
  const [checkedPlaca, setCheckedPlaca] = useState("");
  const [checking, startChecking] = useTransition();
  const [opening, startOpening] = useTransition();
  const [openError, setOpenError] = useState("");
  const [items, setItems] = useState<OrderItem[]>(() => parseSavedItems(state.values?.items));
  const [selected, setSelected] = useState<string | null>(null);
  const placaRef = useRef<HTMLInputElement>(null);

  const normalized = normalizePlaca(placa);

  // Busca la placa medio segundo después de que la persona deja de escribir
  useEffect(() => {
    if (!isValidPlaca(normalized) || normalized === checkedPlaca) return;
    const t = setTimeout(() => {
      startChecking(async () => {
        const result = await lookupPlaca(normalized);
        setMatch(result);
        setCheckedPlaca(normalized);
      });
    }, 500);
    return () => clearTimeout(t);
  }, [normalized, checkedPlaca]);

  const showMatch = Boolean(match && match.placa === normalized);
  const err = state.fieldErrors ?? {};
  const v = state.values ?? {};
  const marked = useMemo(() => [...new Set(items.map((i) => i.component))], [items]);
  const selectedComponent = COMPONENTS.find((c) => c.key === selected) ?? null;

  function toggleService(component: string, service: string) {
    setItems((prev) =>
      prev.some((i) => i.component === component && i.service === service)
        ? prev.filter((i) => !(i.component === component && i.service === service))
        : [...prev, { component, service, note: "" }],
    );
  }

  function serviceLabel(i: OrderItem) {
    const c = COMPONENTS.find((x) => x.key === i.component);
    return { title: c?.title ?? i.component, label: c?.services.find((s) => s.key === i.service)?.label ?? i.service };
  }

  function correctPlaca() {
    setPlaca("");
    setMatch(null);
    setCheckedPlaca("");
    placaRef.current?.focus();
  }

  function receiveAgain(id: string) {
    setOpenError("");
    startOpening(async () => {
      const res = await openExistingVehicle(id);
      if (res?.error) setOpenError(res.error);
    });
  }

  return (
    <form
      action={formAction}
      noValidate
      className="grid gap-5 lg:grid-cols-[minmax(340px,420px)_1fr] lg:grid-rows-[auto_1fr]"
    >
      <input type="hidden" name="items" value={JSON.stringify(items)} />

      {/* ================= REGISTRO ================= */}
      <section className={`${card} lg:col-start-1 lg:row-start-1`} aria-labelledby="registro-title">
        <div className={cardHeader}>
          <h2 id="registro-title" className={cardTitle}>
            Registro de vehículo
          </h2>
          <p className={cardSubtitle}>Placa, datos del cliente y del carro</p>
        </div>

        <div className="flex flex-col gap-5 p-5">
          {/* Placa */}
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="placa" className={label}>
                Placa del vehículo
              </label>
              <PlateScanner onPlate={(p) => setPlaca(p)} />
            </div>
            <div className="relative">
              <input
                ref={placaRef}
                id="placa"
                name="placa"
                value={placa}
                onChange={(e) => setPlaca(e.target.value.toUpperCase())}
                autoComplete="off"
                autoCapitalize="characters"
                autoFocus
                required
                maxLength={10}
                placeholder="ABC123"
                aria-invalid={Boolean(err.placa)}
                aria-describedby="placa-help"
                className={`${input} min-h-14 pr-28 font-display text-2xl tracking-[0.2em] uppercase`}
              />
              <span className="absolute top-1/2 right-4 -translate-y-1/2 text-sm" role="status">
                {checking ? (
                  <span className="text-slate-400">Buscando…</span>
                ) : isValidPlaca(normalized) && checkedPlaca === normalized && !showMatch ? (
                  <span className="text-ok">✓ Nueva</span>
                ) : null}
              </span>
            </div>
            <p id="placa-help" className={`text-xs ${err.placa ? "text-red-400" : "text-slate-500"}`}>
              {err.placa ?? "Solo letras y números. Te avisamos si el carro ya estuvo en el taller."}
            </p>
          </div>

          {showMatch && match && (
            <div role="alert" className="animate-[fadeIn_200ms_ease-out] rounded-xl border border-accent/50 bg-accent/10 p-4">
              <p className="font-display font-semibold text-ink">Este carro ya está registrado</p>
              <p className="mt-1 text-slate-200">
                <strong className="text-accent">{match.placa}</strong> · {match.description}
                {match.customerName ? ` · ${match.customerName}` : ""}
              </p>
              <p className="text-sm text-slate-400">Estado actual: {match.statusLabel}</p>
              <div className="mt-4 flex flex-col gap-2">
                {match.inPlant ? (
                  <Link href={`/vehicle/${match.id}`} className={btnPrimary}>
                    Usar este vehículo
                  </Link>
                ) : (
                  <button type="button" onClick={() => receiveAgain(match.id)} disabled={opening} className={btnPrimary}>
                    {opening ? "Abriendo…" : "Recibirlo de nuevo"}
                  </button>
                )}
                <button type="button" onClick={correctPlaca} className={btnGhost}>
                  Es otra placa, corregir
                </button>
              </div>
              {match.inPlant && <p className="mt-3 text-xs text-slate-400">Ya está en planta: se abrirá su ficha.</p>}
              {openError && <p className="mt-3 text-sm text-red-400">{openError}</p>}
            </div>
          )}

          {!showMatch && (
            <>
              <Field label="Nombre del cliente" name="customer_name" error={err.customer_name} icon="user">
                <input
                  id="customer_name"
                  name="customer_name"
                  defaultValue={v.customer_name}
                  autoComplete="name"
                  required
                  placeholder="Ej. Juan Carlos Pérez"
                  aria-invalid={Boolean(err.customer_name)}
                  className={`${input} pl-11`}
                />
              </Field>
              <Field
                label="WhatsApp"
                name="customer_whatsapp"
                error={err.customer_whatsapp}
                help="Si el cliente ya existe, lo reconocemos por este número."
                icon="phone"
              >
                <input
                  id="customer_whatsapp"
                  name="customer_whatsapp"
                  defaultValue={v.customer_whatsapp}
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  required
                  placeholder="300 123 4567"
                  aria-invalid={Boolean(err.customer_whatsapp)}
                  className={`${input} pl-11`}
                />
              </Field>
              <Field label="Correo (opcional)" name="customer_email" error={err.customer_email} icon="mail">
                <input
                  id="customer_email"
                  name="customer_email"
                  defaultValue={v.customer_email}
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  placeholder="cliente@correo.com"
                  aria-invalid={Boolean(err.customer_email)}
                  className={`${input} pl-11`}
                />
              </Field>

              <div className="grid grid-cols-2 gap-3">
                <Field label="Marca" name="brand" error={err.brand}>
                  <input id="brand" name="brand" defaultValue={v.brand} placeholder="Mazda" className={input} />
                </Field>
                <Field label="Línea" name="model" error={err.model}>
                  <input id="model" name="model" defaultValue={v.model} placeholder="CX-30" className={input} />
                </Field>
                <Field label="Año" name="year" error={err.year}>
                  <input
                    id="year"
                    name="year"
                    defaultValue={v.year}
                    inputMode="numeric"
                    placeholder="2021"
                    aria-invalid={Boolean(err.year)}
                    className={input}
                  />
                </Field>
                <Field label="Kilometraje" name="mileage" error={err.mileage}>
                  <input
                    id="mileage"
                    name="mileage"
                    defaultValue={v.mileage}
                    inputMode="numeric"
                    placeholder="45000"
                    aria-invalid={Boolean(err.mileage)}
                    className={input}
                  />
                </Field>
              </div>
              <Field label="Tipo de carrocería" name="body_type" error={err.body_type}>
                <select id="body_type" name="body_type" defaultValue={v.body_type ?? ""} className={input}>
                  <option value="">Elegir…</option>
                  {BODY_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </Field>
            </>
          )}
        </div>
      </section>

      {/* ================= DIAGNÓSTICO 3D ================= */}
      <section
        className={`${card} flex flex-col overflow-hidden lg:sticky lg:top-24 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-start`}
        aria-labelledby="diag-title"
      >
        <div className={cardHeader}>
          <h2 id="diag-title" className={cardTitle}>
            Diagnóstico interactivo 3D
          </h2>
          <p className={cardSubtitle}>Toca una parte del carro (llanta, rin, capó, vidrio, puerta, luces) para ver sus servicios. Arrastra para girarlo.</p>
        </div>

        <div className="relative h-[380px] sm:h-[460px] lg:h-[min(640px,calc(100dvh-190px))]">
          <CarViewer selected={selected} marked={marked} onSelect={setSelected} />

          {selectedComponent && (
            <div
              key={selectedComponent.key}
              role="dialog"
              aria-label={`Servicios de ${selectedComponent.title}`}
              className="absolute top-3 left-3 z-40 w-[min(300px,calc(100%-1.5rem))] animate-[fadeIn_180ms_ease-out] overflow-hidden rounded-xl border border-line bg-panel/95 shadow-2xl backdrop-blur"
            >
              <div className="flex items-center justify-between bg-accent px-4 py-2.5">
                {selectedComponent.key === "motor" || selectedComponent.key === "bateria" ? (
                  <div className="flex gap-1" role="group" aria-label="Zona bajo el capó">
                    {(["motor", "bateria"] as const).map((k) => (
                      <button
                        key={k}
                        type="button"
                        onClick={() => setSelected(k)}
                        aria-pressed={selected === k}
                        className={`min-h-9 rounded-lg px-2.5 text-sm font-semibold transition ${
                          selected === k ? "bg-white text-accent" : "text-white/90 hover:bg-white/15"
                        }`}
                      >
                        {k === "motor" ? "Motor" : "Batería"}
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="font-display font-semibold text-white">{selectedComponent.title}</p>
                )}
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  aria-label="Cerrar"
                  className="-mr-2 flex size-9 items-center justify-center rounded-lg text-white/90 hover:bg-white/15"
                >
                  ✕
                </button>
              </div>
              <ul className="flex flex-col divide-y divide-line">
                {selectedComponent.services.map((s) => {
                  const added = items.some((i) => i.component === selectedComponent.key && i.service === s.key);
                  return (
                    <li key={s.key} className="flex items-center gap-3 px-4 py-3">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-ink">{s.label}</p>
                        <p className="text-xs text-slate-400">{s.hint}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleService(selectedComponent.key, s.key)}
                        aria-pressed={added}
                        className={`min-h-10 shrink-0 rounded-lg px-3 text-sm font-semibold transition active:scale-95 ${
                          added
                            ? "bg-ok/15 text-ok ring-1 ring-ok/40"
                            : "bg-accent text-white hover:bg-accent-2"
                        }`}
                      >
                        {added ? "✓ Añadido" : "+ Añadir"}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center px-3">
            <p className="rounded-full border border-line bg-panel/90 px-4 py-2 text-xs text-slate-300 backdrop-blur">
              Zona: <strong className="text-ink">{selectedComponent?.title ?? "ninguna"}</strong>
              <span className="mx-2 text-slate-600">|</span>
              <span className="text-accent">
                {items.length} {items.length === 1 ? "servicio" : "servicios"} en la orden
              </span>
            </p>
          </div>
        </div>
      </section>

      {/* ================= ORDEN ================= */}
      {!showMatch && (
        <section className={`${card} lg:col-start-1 lg:row-start-2 lg:self-start`} aria-labelledby="orden-title">
          <div className={cardHeader}>
            <h2 id="orden-title" className={cardTitle}>
              Servicios añadidos
            </h2>
            <p className={cardSubtitle}>Lo que marcaste en el carro 3D</p>
          </div>
          <div className="flex flex-col gap-4 p-5">
            {items.length === 0 ? (
              <p className="rounded-lg border border-dashed border-line px-4 py-5 text-center text-sm text-slate-400">
                Aún no hay servicios. Toca las partes del carro para añadirlos.
              </p>
            ) : (
              <ol className="flex flex-col gap-2">
                {items.map((i, n) => {
                  const info = serviceLabel(i);
                  return (
                    <li
                      key={`${i.component}:${i.service}`}
                      className="flex animate-[fadeIn_180ms_ease-out] items-center gap-3 rounded-lg border border-line bg-panel-2 px-3 py-2"
                    >
                      <span className="text-sm text-slate-500 tabular-nums">{n + 1}.</span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-ink">{info.label}</p>
                        <p className="text-xs text-slate-400">{info.title}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleService(i.component, i.service)}
                        aria-label={`Quitar ${info.label}`}
                        className="flex size-10 items-center justify-center rounded-lg text-slate-400 hover:bg-line hover:text-ink"
                      >
                        ✕
                      </button>
                    </li>
                  );
                })}
              </ol>
            )}

            {state.error && (
              <p role="alert" className="rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-300">
                {state.error}
              </p>
            )}

            <button type="submit" disabled={saving || checking} className={`${btnPrimary} min-h-14 w-full text-lg`}>
              {saving ? "Generando orden…" : "Iniciar orden de servicio →"}
            </button>
          </div>
        </section>
      )}
    </form>
  );
}

const ICONS = {
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 8a7 7 0 0 1 14 0",
  phone:
    "M5 4h3l1.5 4-2 1.2a11 11 0 0 0 5.3 5.3l1.2-2 4 1.5v3a2 2 0 0 1-2 2A15 15 0 0 1 3 6a2 2 0 0 1 2-2Z",
  mail: "M4 6h16v12H4zM4 7l8 6 8-6",
};

function Field({
  label: text,
  name,
  error,
  help,
  icon,
  children,
}: {
  label: string;
  name: string;
  error?: string;
  help?: string;
  icon?: keyof typeof ICONS;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={name} className={label}>
        {text}
      </label>
      <div className="relative">
        {icon && (
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-slate-500"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.8}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d={ICONS[icon]} />
          </svg>
        )}
        {children}
      </div>
      {(error || help) && <p className={`text-xs ${error ? "text-red-400" : "text-slate-500"}`}>{error ?? help}</p>}
    </div>
  );
}
