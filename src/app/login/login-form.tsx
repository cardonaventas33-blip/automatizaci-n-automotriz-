"use client";

import { useActionState } from "react";
import { useSearchParams } from "next/navigation";
import { btnPrimary, input, label } from "@/lib/ui";
import { signIn, type LoginState } from "./actions";

const initialState: LoginState = {};

export function LoginForm() {
  const [state, formAction, pending] = useActionState(signIn, initialState);
  const inactive = useSearchParams().get("estado") === "inactiva";

  return (
    <form action={formAction} className="flex flex-col gap-5" noValidate>
      {inactive && !state.error && (
        <p role="status" className="rounded-lg border border-accent/40 bg-accent/10 px-4 py-3 text-sm text-slate-200">
          Tu cuenta todavía no está activa. Pídele al administrador que la active.
        </p>
      )}

      <div className="flex flex-col gap-2">
        <label htmlFor="email" className={label}>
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
          className={input}
          placeholder="asesor@taller.com"
        />
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="password" className={label}>
          Contraseña
        </label>
        <input id="password" name="password" type="password" autoComplete="current-password" required className={input} />
      </div>

      {state.error && (
        <p role="alert" className="rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {state.error}
        </p>
      )}

      <button type="submit" disabled={pending} className={btnPrimary}>
        {pending ? "Entrando…" : "Iniciar sesión"}
      </button>
    </form>
  );
}
