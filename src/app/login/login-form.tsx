"use client";

import { useActionState } from "react";
import { useSearchParams } from "next/navigation";
import { signIn, type LoginState } from "./actions";

const initialState: LoginState = {};

export function LoginForm() {
  const [state, formAction, pending] = useActionState(signIn, initialState);
  const inactive = useSearchParams().get("estado") === "inactiva";

  return (
    <form action={formAction} className="flex flex-col gap-5" noValidate>
      {inactive && !state.error && (
        <p role="status" className="rounded-lg bg-amber/10 px-4 py-3 text-sm text-ink ring-1 ring-amber/40">
          Tu cuenta todavía no está activa. Pídele al administrador que la active.
        </p>
      )}

      <div className="flex flex-col gap-2">
        <label htmlFor="email" className="text-sm font-medium text-ink">
          Correo
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          required
          defaultValue={state.email}
          className="min-h-12 rounded-lg border border-slate-300 bg-white px-4 text-base outline-none transition focus:border-navy focus:ring-2 focus:ring-amber/60"
          placeholder="asesor@taller.com"
        />
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="password" className="text-sm font-medium text-ink">
          Contraseña
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className="min-h-12 rounded-lg border border-slate-300 bg-white px-4 text-base outline-none transition focus:border-navy focus:ring-2 focus:ring-amber/60"
        />
      </div>

      {state.error && (
        <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800 ring-1 ring-red-200">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="min-h-12 rounded-lg bg-navy font-semibold text-paper transition hover:bg-ink active:scale-[0.98] disabled:opacity-60"
      >
        {pending ? "Entrando…" : "Iniciar sesión"}
      </button>
    </form>
  );
}
