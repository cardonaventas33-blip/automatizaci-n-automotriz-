"use client";

import { useState, useTransition } from "react";
import { input, label } from "@/lib/ui";
import { createStaffUser, setUserActive, setUserRole } from "./actions";

type Role = "asesor" | "admin";
type User = { id: string; name: string; email: string; role: Role; active: boolean };

export function UserRow({ user, isMe }: { user: User; isMe: boolean }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");

  function run(fn: () => Promise<{ ok: true } | { ok: false; error: string }>) {
    setError("");
    startTransition(async () => {
      try {
        const res = await fn();
        if (!res.ok) setError(res.error);
      } catch {
        setError("No se pudo conectar con el servidor. Recarga la página e intenta de nuevo.");
      }
    });
  }

  function toggleActive() {
    const msg = user.active
      ? `¿Desactivar la cuenta de ${user.name}? Ya no podrá entrar. Sus carros y fotos se conservan.`
      : `¿Activar de nuevo la cuenta de ${user.name}?`;
    if (window.confirm(msg)) run(() => setUserActive(user.id, !user.active));
  }

  return (
    <li className={`flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center ${user.active ? "" : "opacity-60"}`}>
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium text-white">
          {user.name} {isMe && <span className="text-xs font-normal text-slate-400">(tú)</span>}
        </p>
        <p className="truncate text-sm text-slate-400">{user.email}</p>
        <p className="mt-1 flex flex-wrap gap-2 text-xs">
          <span
            className={`rounded-full px-2 py-0.5 ring-1 ${
              user.role === "admin" ? "bg-accent/15 text-accent ring-accent/40" : "bg-panel-2 text-slate-300 ring-line"
            }`}
          >
            {user.role === "admin" ? "Administrador" : "Asesor"}
          </span>
          <span
            className={`rounded-full px-2 py-0.5 ring-1 ${
              user.active ? "bg-ok/10 text-ok ring-ok/30" : "bg-red-500/10 text-red-300 ring-red-500/30"
            }`}
          >
            {user.active ? "Activa" : "Desactivada"}
          </span>
        </p>
        {error && (
          <p role="alert" className="mt-2 text-sm text-red-300">
            {error}
          </p>
        )}
      </div>
      {!isMe && (
        <div className="flex gap-2">
          <label className="sr-only" htmlFor={`rol-${user.id}`}>
            Rol de {user.name}
          </label>
          <select
            id={`rol-${user.id}`}
            value={user.role}
            disabled={pending}
            onChange={(e) => {
              const role = e.target.value as Role;
              const msg =
                role === "admin"
                  ? `¿Hacer administrador a ${user.name}? Podrá crear y desactivar cuentas y ver toda la actividad.`
                  : `¿Cambiar a ${user.name} a asesor?`;
              if (window.confirm(msg)) run(() => setUserRole(user.id, role));
            }}
            className="min-h-11 rounded-lg border border-line bg-panel-2 px-3 text-sm text-slate-200"
          >
            <option value="asesor">Asesor</option>
            <option value="admin">Administrador</option>
          </select>
          <button
            type="button"
            onClick={toggleActive}
            disabled={pending}
            className={`min-h-11 rounded-lg border px-4 text-sm font-medium transition disabled:opacity-50 ${
              user.active
                ? "border-red-500/40 text-red-300 hover:bg-red-500/10"
                : "border-ok/40 text-ok hover:bg-ok/10"
            }`}
          >
            {pending ? "…" : user.active ? "Desactivar" : "Activar"}
          </button>
        </div>
      )}
    </li>
  );
}

export function NewUserForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("asesor");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [msg, setMsg] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    startTransition(async () => {
      let res: Awaited<ReturnType<typeof createStaffUser>>;
      try {
        res = await createStaffUser({ name, email, role, password });
      } catch {
        res = { ok: false, error: "No se pudo conectar con el servidor. Recarga la página e intenta de nuevo." };
      }
      if (!res.ok) {
        setMsg({ kind: "error", text: res.error });
        return;
      }
      setMsg({
        kind: "ok",
        text: `Cuenta creada para ${name}. Dale su correo y la contraseña temporal en persona (no por chat público).`,
      });
      setName("");
      setEmail("");
      setPassword("");
      setRole("asesor");
    });
  }

  return (
    <section className="h-fit rounded-2xl border border-line bg-panel" aria-labelledby="nuevo-usuario">
      <h2 id="nuevo-usuario" className="border-b border-line px-5 py-4 text-sm font-semibold tracking-wide text-white uppercase">
        Nueva cuenta
      </h2>
      <form onSubmit={submit} className="flex flex-col gap-4 p-5">
        <label className={label}>
          Nombre
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={80}
            autoComplete="off"
            placeholder="Ej.: Laura Gómez"
            className={input}
          />
        </label>
        <label className={label}>
          Correo
          <input
            required
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="off"
            placeholder="laura@taller.com"
            className={input}
          />
        </label>
        <label className={label}>
          Rol
          <select value={role} onChange={(e) => setRole(e.target.value as Role)} className={input}>
            <option value="asesor">Asesor</option>
            <option value="admin">Administrador</option>
          </select>
        </label>
        <label className={label}>
          Contraseña temporal
          <span className="flex gap-2">
            <input
              required
              type={showPw ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={8}
              maxLength={72}
              autoComplete="new-password"
              className={`${input} flex-1`}
            />
            <button
              type="button"
              onClick={() => setShowPw((v) => !v)}
              className="min-h-11 rounded-lg border border-line px-3 text-sm text-slate-300 hover:bg-panel-2"
              aria-pressed={showPw}
            >
              {showPw ? "Ocultar" : "Ver"}
            </button>
          </span>
          <span className="text-xs font-normal text-slate-400">Mínimo 8 caracteres.</span>
        </label>
        <button
          type="submit"
          disabled={pending}
          className="min-h-12 rounded-xl bg-accent px-5 text-base font-semibold text-white transition hover:bg-accent-2 disabled:opacity-50"
        >
          {pending ? "Creando…" : "Crear cuenta"}
        </button>
        {msg && (
          <p
            role={msg.kind === "error" ? "alert" : "status"}
            className={`rounded-lg px-3 py-2 text-sm ${
              msg.kind === "error"
                ? "border border-red-500/40 bg-red-500/10 text-red-300"
                : "border border-ok/30 bg-ok/10 text-ok"
            }`}
          >
            {msg.text}
          </p>
        )}
      </form>
    </section>
  );
}
