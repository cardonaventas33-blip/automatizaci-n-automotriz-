"use client";

import { useState } from "react";
import { CarViewer } from "@/components/car3d/car-viewer";

/** 3D de solo lectura: muestra en naranja las zonas que tienen servicios. */
export function OrderViewer({ marked }: { marked: string[] }) {
  const [selected, setSelected] = useState<string | null>(null);
  return <CarViewer selected={selected} marked={marked} onSelect={(k) => setSelected(k === selected ? null : k)} />;
}
