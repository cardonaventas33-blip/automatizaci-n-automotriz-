import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { AppHeader, AppHeaderSkeleton } from "@/components/app-header";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Annotator, type Pin } from "./annotator";

export const metadata: Metadata = {
  title: "Marcar sobre la foto · Seguimiento Taller",
};

type Params = Promise<{ id: string; photoId: string }>;

export default function PhotoPage({ params }: { params: Params }) {
  return (
    <div className="flex flex-1 flex-col">
      <Suspense fallback={<AppHeaderSkeleton />}>
        <AppHeader />
      </Suspense>
      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-5 px-4 py-6 sm:px-6">
        <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-panel" />}>
          <PhotoDetail params={params} />
        </Suspense>
      </main>
    </div>
  );
}

async function PhotoDetail({ params }: { params: Params }) {
  const user = await requireStaff();
  const { id, photoId } = await params;
  const uuid = z.string().uuid();
  if (!uuid.safeParse(id).success || !uuid.safeParse(photoId).success) notFound();

  const supabase = await createClient();
  const [{ data: photo }, { data: siblings }] = await Promise.all([
    supabase
      .from("photos")
      .select(
        "id, vehicle_id, storage_path, taken_by, created_at, vehicle:vehicles(placa), annotations(id, x_pct, y_pct, text, author_id, created_at, author:profiles(name, email))",
      )
      .eq("id", photoId)
      .eq("vehicle_id", id)
      .maybeSingle(),
    supabase.from("photos").select("id").eq("vehicle_id", id).order("created_at"),
  ]);
  if (!photo) notFound();

  const { data: signed } = await supabase.storage.from("vehicle-photos").createSignedUrl(photo.storage_path, 3600);

  const isAdmin = user.role === "admin";
  const pins: Pin[] = [...(photo.annotations ?? [])]
    .sort((a, b) => a.created_at.localeCompare(b.created_at))
    .map((a) => ({
      id: a.id,
      x: a.x_pct,
      y: a.y_pct,
      text: a.text,
      author: a.author?.name || a.author?.email || "—",
      createdAt: a.created_at,
      canDelete: isAdmin || a.author_id === user.id,
    }));

  const order = (siblings ?? []).map((s) => s.id);
  const idx = order.indexOf(photo.id);
  const prev = idx > 0 ? order[idx - 1] : null;
  const next = idx >= 0 && idx < order.length - 1 ? order[idx + 1] : null;

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={`/vehicle/${id}`}
          className="inline-flex min-h-11 items-center text-sm font-medium text-slate-400 hover:text-white"
        >
          ← Volver a la ficha {photo.vehicle?.placa ? `de ${photo.vehicle.placa}` : ""}
        </Link>
        <nav aria-label="Otras fotos" className="flex items-center gap-2 text-sm">
          <span className="text-slate-500">
            Foto {idx + 1} de {order.length}
          </span>
          {prev && (
            <Link
              href={`/vehicle/${id}/foto/${prev}`}
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-line bg-panel px-3 text-slate-200 hover:border-slate-500"
              aria-label="Foto anterior"
            >
              ←
            </Link>
          )}
          {next && (
            <Link
              href={`/vehicle/${id}/foto/${next}`}
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-line bg-panel px-3 text-slate-200 hover:border-slate-500"
              aria-label="Foto siguiente"
            >
              →
            </Link>
          )}
        </nav>
      </div>

      <Annotator
        key={photo.id}
        vehicleId={id}
        photoId={photo.id}
        url={signed?.signedUrl ?? null}
        pins={pins}
        canDeletePhoto={isAdmin || photo.taken_by === user.id}
      />
    </>
  );
}
