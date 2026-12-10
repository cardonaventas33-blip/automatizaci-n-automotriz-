"use client";

import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore, useTransition } from "react";
import { STATUSES, statusInfo } from "@/lib/status";
import { card, cardHeader, cardSubtitle, cardTitle, input, label } from "@/lib/ui";
import { changeStatus } from "./status-actions";

type Props = {
  vehicleId: string;
  publicId: string;
  placa: string;
  status: string;
  customerName: string | null;
  customerWhatsapp: string | null;
};

const noop = () => () => {};

/** Mensaje que se manda por WhatsApp al cliente. */
function buildMessage(name: string | null, placa: string, url: string) {
  const first = name?.trim().split(/\s+/)[0];
  return `Hola${first ? ` ${first}` : ""}, tu vehículo ${placa} ya está en nuestro taller. Aquí puedes ver su estado y las fotos del diagnóstico: ${url}`;
}

export function VehicleActions({ vehicleId, publicId, placa, status, customerName, customerWhatsapp }: Props) {
  const router = useRouter();
  // La dirección de la página (localhost o Vercel) solo se conoce en el navegador.
  const origin = useSyncExternalStore(noop, () => window.location.origin, () => "");
  const publicUrl = origin ? `${origin}/public/${publicId}` : "";

  const [newStatus, setNewStatus] = useState(status);
  const [note, setNote] = useState("");
  const [msg, setMsg] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [pending, startTransition] = useTransition();

  function saveStatus(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    startTransition(async () => {
      const res = await changeStatus({ vehicleId, status: newStatus, note });
      if (!res.ok) {
        setMsg({ kind: "error", text: res.error });
        return;
      }
      setNote("");
      setMsg({ kind: "ok", text: `Estado cambiado a "${statusInfo(newStatus).label}". El cliente ya lo ve en su link.` });
      router.refresh();
    });
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt("Copia este link:", publicUrl);
    }
  }

  const waHref =
    customerWhatsapp && publicUrl
      ? `https://wa.me/${customerWhatsapp}?text=${encodeURIComponent(buildMessage(customerName, placa, publicUrl))}`
      : null;

  return (
    <div className="grid gap-5 md:grid-cols-2">
      <section className={card} aria-labelledby="estado-title">
        <div className={cardHeader}>
          <h2 id="estado-title" className={cardTitle}>
            Cambiar estado
          </h2>
          <p className={cardSubtitle}>El cliente ve cada cambio en su link</p>
        </div>
        <form onSubmit={saveStatus} className="flex flex-col gap-4 p-5">
          <fieldset className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            <legend className="sr-only">Nuevo estado</legend>
            {STATUSES.map((s) => (
              <label
                key={s.value}
                className={`flex min-h-12 cursor-pointer items-center justify-center rounded-xl px-2 text-center text-sm font-medium ring-1 transition has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent ${
                  newStatus === s.value ? `${s.tone} ring-2` : "bg-panel-2 text-slate-300 ring-line hover:ring-slate-500"
                }`}
              >
                <input
                  type="radio"
                  name="status"
                  value={s.value}
                  checked={newStatus === s.value}
                  onChange={() => setNewStatus(s.value)}
                  className="sr-only"
                />
                {s.label}
              </label>
            ))}
          </fieldset>
          <label className={label}>
            Nota para el cliente (opcional)
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={300}
              rows={2}
              placeholder="Ej.: Encontramos desgaste en las pastillas de freno."
              className={`${input} resize-none py-3`}
            />
          </label>
          <button
            type="submit"
            disabled={pending || (newStatus === status && !note.trim())}
            className="min-h-12 rounded-xl bg-accent px-5 text-base font-semibold text-white transition hover:bg-accent-2 disabled:opacity-50"
          >
            {pending ? "Guardando…" : "Guardar estado"}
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

      <section className={card} aria-labelledby="link-title">
        <div className={cardHeader}>
          <h2 id="link-title" className={cardTitle}>
            Enviar link al cliente
          </h2>
          <p className={cardSubtitle}>Lo abre sin crear cuenta</p>
        </div>
        <div className="flex flex-col gap-3 p-5">
          {waHref ? (
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#25D366] px-5 text-base font-semibold text-[#062b16] transition hover:brightness-105"
            >
              <svg viewBox="0 0 24 24" aria-hidden className="size-5 fill-current">
                <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.3-.4.8-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z" />
              </svg>
              Enviar por WhatsApp
            </a>
          ) : (
            <p className="text-sm text-slate-400">Este carro no tiene WhatsApp del cliente.</p>
          )}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={copyLink}
              disabled={!publicUrl}
              className="min-h-12 flex-1 rounded-xl border border-line bg-panel-2 px-4 text-sm font-medium text-slate-200 hover:border-slate-500"
            >
              {copied ? "✓ Link copiado" : "Copiar link"}
            </button>
            <a
              href={publicUrl || undefined}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-12 flex-1 items-center justify-center rounded-xl border border-line bg-panel-2 px-4 text-sm font-medium text-slate-200 hover:border-slate-500"
            >
              Ver como cliente ↗
            </a>
          </div>
          <p className="text-xs break-all text-slate-500">{publicUrl}</p>
        </div>
      </section>
    </div>
  );
}
