"use client";

import { useActionState, useEffect, useRef } from "react";
import { btnPrimary, input, label } from "@/lib/ui";
import { changePassword, type PasswordState } from "./actions";

const initialState: PasswordState = {};

export function PasswordForm() {
  const [state, formAction, pending] = useActionState(changePassword, initialState);
  const formRef = useRef<HTMLFormElement>(null);

  // Si salió bien, se borran los campos.
  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className="flex flex-col gap-4 p-5" noValidate>
      <div className="flex flex-col gap-2">
        <label htmlFor="current" className={label}>
          Contraseña actual
        </label>
        <input id="current" name="current" type="password" autoComplete="current-password" required className={input} />
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor="next" className={label}>
          Nueva contraseña
        </label>
        <input
          id="next"
          name="next"
          type="password"
          autoComplete="new-password"
          minLength={8}
          required
          aria-describedby="next-hint"
          className={input}
        />
        <p id="next-hint" className="text-xs text-slate-500">
          Mínimo 8 caracteres. Mejor si mezclas letras y números.
        </p>
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor="confirm" className={label}>
          Repite la nueva contraseña
        </label>
        <input id="confirm" name="confirm" type="password" autoComplete="new-password" required className={input} />
      </div>

      {state.error && (
        <p role="alert" className="rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {state.error}
        </p>
      )}
      {state.ok && (
        <p role="status" className="rounded-lg border border-ok/40 bg-ok/10 px-4 py-3 text-sm text-ok">
          ✓ Listo, tu contraseña se cambió. La próxima vez entra con la nueva.
        </p>
      )}

      <button type="submit" disabled={pending} className={`${btnPrimary} self-start`}>
        {pending ? "Guardando…" : "Cambiar contraseña"}
      </button>
    </form>
  );
}
