"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { BODY_TYPES, isValidPlaca, normalizePlaca } from "@/lib/normalize";
import {
  createReception,
  lookupPlaca,
  openExistingVehicle,
  type PlacaMatch,
  type ReceptionState,
} from "./actions";

const initialState: ReceptionState = {};

const inputClass =
  "min-h-12 w-full rounded-lg border border-slate-300 bg-white px-4 text-base outline-none transition focus:border-navy focus:ring-2 focus:ring-amber/60 aria-[invalid=true]:border-red-500";

export function ReceptionForm() {
  const [state, formAction, saving] = useActionState(createReception, initialState);
  const [placa, setPlaca] = useState(state.values?.placa ?? "");
  const [match, setMatch] = useState<PlacaMatch | null>(null);
  const [checkedPlaca, setCheckedPlaca] = useState("");
  const [checking, startChecking] = useTransition();
  const [opening, startOpening] = useTransition();
  const [openError, setOpenError] = useState("");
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

  const showMatch = match && match.placa === normalized;
  const err = state.fieldErrors ?? {};
  const v = state.values ?? {};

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
    <form action={formAction} className="flex flex-col gap-8" noValidate>
      {/* ---------- PLACA ---------- */}
      <section className="flex flex-col gap-3">
        <label htmlFor="placa" className="font-display text-lg font-semibold text-navy">
          Placa
        </label>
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
            className={`${inputClass} min-h-14 font-display text-2xl tracking-[0.2em] uppercase`}
          />
          {checking && (
            <span className="absolute top-1/2 right-4 -translate-y-1/2 text-sm text-slate-500" role="status">
              Buscando…
            </span>
          )}
        </div>
        <p id="placa-help" className={`text-sm ${err.placa ? "text-red-700" : "text-slate-500"}`}>
          {err.placa ?? "Solo letras y números. Te avisamos si el carro ya estuvo en el taller."}
        </p>

        {showMatch && (
          <div
            role="alert"
            className="animate-[fadeIn_200ms_ease-out] rounded-2xl bg-amber/10 p-5 ring-1 ring-amber/50"
          >
            <p className="font-display font-semibold text-navy">Este carro ya está registrado</p>
            <p className="mt-1 text-ink">
              <strong>{match.placa}</strong> · {match.description}
              {match.customerName ? ` · ${match.customerName}` : ""}
            </p>
            <p className="text-sm text-slate-600">Estado actual: {match.statusLabel}</p>

            <div className="mt-4 flex flex-col gap-2 sm:flex-row">
              {match.inPlant ? (
                <Link
                  href={`/vehicle/${match.id}`}
                  className="inline-flex min-h-12 items-center justify-center rounded-lg bg-navy px-5 font-semibold text-paper transition hover:bg-ink active:scale-[0.98]"
                >
                  Usar este vehículo
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => receiveAgain(match.id)}
                  disabled={opening}
                  className="min-h-12 rounded-lg bg-navy px-5 font-semibold text-paper transition hover:bg-ink active:scale-[0.98] disabled:opacity-60"
                >
                  {opening ? "Abriendo…" : "Recibirlo de nuevo"}
                </button>
              )}
              <button
                type="button"
                onClick={correctPlaca}
                className="min-h-12 rounded-lg bg-white px-5 font-medium text-navy ring-1 ring-slate-300 transition hover:bg-slate-50"
              >
                Es otra placa, corregir
              </button>
            </div>
            {match.inPlant && (
              <p className="mt-3 text-sm text-slate-600">Ya está en planta: se abrirá su ficha.</p>
            )}
            {openError && <p className="mt-3 text-sm text-red-700">{openError}</p>}
          </div>
        )}
      </section>

      {!showMatch && (
        <>
          {/* ---------- CLIENTE ---------- */}
          <fieldset className="flex flex-col gap-4">
            <legend className="mb-3 font-display text-lg font-semibold text-navy">Cliente</legend>
            <Field label="Nombre completo" name="customer_name" error={err.customer_name}>
              <input
                id="customer_name"
                name="customer_name"
                defaultValue={v.customer_name}
                autoComplete="name"
                required
                placeholder="Ej. Laura Gómez"
                aria-invalid={Boolean(err.customer_name)}
                className={inputClass}
              />
            </Field>
            <Field
              label="WhatsApp"
              name="customer_whatsapp"
              error={err.customer_whatsapp}
              help="Celular de 10 dígitos. Si el cliente ya existe, lo reconocemos por este número."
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
                className={inputClass}
              />
            </Field>
            <Field label="Correo (opcional)" name="customer_email" error={err.customer_email}>
              <input
                id="customer_email"
                name="customer_email"
                defaultValue={v.customer_email}
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder="cliente@correo.com"
                aria-invalid={Boolean(err.customer_email)}
                className={inputClass}
              />
            </Field>
          </fieldset>

          {/* ---------- VEHÍCULO ---------- */}
          <fieldset className="flex flex-col gap-4">
            <legend className="mb-3 font-display text-lg font-semibold text-navy">Vehículo</legend>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Marca" name="brand" error={err.brand}>
                <input id="brand" name="brand" defaultValue={v.brand} placeholder="Ej. Mazda" className={inputClass} />
              </Field>
              <Field label="Línea / modelo" name="model" error={err.model}>
                <input id="model" name="model" defaultValue={v.model} placeholder="Ej. CX-30" className={inputClass} />
              </Field>
              <Field label="Año" name="year" error={err.year}>
                <input
                  id="year"
                  name="year"
                  defaultValue={v.year}
                  inputMode="numeric"
                  placeholder="Ej. 2021"
                  aria-invalid={Boolean(err.year)}
                  className={inputClass}
                />
              </Field>
              <Field label="Kilometraje" name="mileage" error={err.mileage}>
                <input
                  id="mileage"
                  name="mileage"
                  defaultValue={v.mileage}
                  inputMode="numeric"
                  placeholder="Ej. 45000"
                  aria-invalid={Boolean(err.mileage)}
                  className={inputClass}
                />
              </Field>
            </div>
            <Field label="Tipo de carrocería" name="body_type" error={err.body_type}>
              <select id="body_type" name="body_type" defaultValue={v.body_type ?? ""} className={inputClass}>
                <option value="">Elegir…</option>
                {BODY_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </Field>
          </fieldset>

          {state.error && (
            <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-red-800 ring-1 ring-red-200">
              {state.error}
            </p>
          )}

          <div className="sticky bottom-0 -mx-4 border-t border-slate-200 bg-paper/95 px-4 py-4 backdrop-blur sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:p-0">
            <button
              type="submit"
              disabled={saving || checking}
              className="min-h-14 w-full rounded-lg bg-amber text-lg font-semibold text-navy transition hover:brightness-105 active:scale-[0.98] disabled:opacity-60"
            >
              {saving ? "Guardando…" : "Guardar y abrir diagnóstico"}
            </button>
          </div>
        </>
      )}
    </form>
  );
}

function Field({
  label,
  name,
  error,
  help,
  children,
}: {
  label: string;
  name: string;
  error?: string;
  help?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={name} className="text-sm font-medium text-ink">
        {label}
      </label>
      {children}
      {(error || help) && (
        <p className={`text-sm ${error ? "text-red-700" : "text-slate-500"}`}>{error ?? help}</p>
      )}
    </div>
  );
}
