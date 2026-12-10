// Zonas del carro que se pueden tocar en el 3D y los servicios de cada una.
// Para agregar o cambiar servicios, edita esta lista.

export type Component = {
  key: string;
  title: string;
  /** Punto del carro en 3D (x = largo, y = alto, z = ancho). */
  position: [number, number, number];
  services: { key: string; label: string; hint: string }[];
};

export const COMPONENTS: Component[] = [
  {
    key: "llantas",
    title: "Llantas",
    position: [1.38, 0.34, 0.98],
    services: [
      { key: "balanceo", label: "Rotación y balanceo", hint: "Desgaste irregular o vibración" },
      { key: "cambio_llantas", label: "Cambio de llantas", hint: "Labrado bajo el mínimo" },
      { key: "alineacion", label: "Alineación", hint: "El carro se va hacia un lado" },
    ],
  },
  {
    key: "frenos",
    title: "Frenos",
    position: [-1.36, 0.34, 0.98],
    services: [
      { key: "pastillas", label: "Cambio de pastillas", hint: "Ruido o pedal largo" },
      { key: "discos", label: "Rectificar discos", hint: "Vibración al frenar" },
      { key: "liquido_frenos", label: "Cambio de líquido", hint: "Líquido oscuro o bajo" },
    ],
  },
  {
    key: "motor",
    title: "Motor",
    position: [1.55, 0.98, 0],
    services: [
      { key: "aceite", label: "Aceite y filtros", hint: "Mantenimiento preventivo" },
      { key: "revision_motor", label: "Revisión general del motor", hint: "Ruidos, testigo encendido" },
      { key: "refrigeracion", label: "Sistema de refrigeración", hint: "Temperatura alta o fugas" },
    ],
  },
  {
    key: "iluminacion",
    title: "Iluminación",
    position: [2.24, 0.78, 0.62],
    services: [
      { key: "ajuste_faros", label: "Ajuste de farolas", hint: "Luz desalineada" },
      { key: "bombillos", label: "Cambio de bombillos", hint: "Luz fundida o débil" },
    ],
  },
  {
    key: "vidrios",
    title: "Vidrios",
    position: [0.72, 1.28, 0],
    services: [
      { key: "parabrisas", label: "Parabrisas", hint: "Fisura o impacto" },
      { key: "plumillas", label: "Cambio de plumillas", hint: "Barren mal o hacen ruido" },
    ],
  },
  {
    key: "carroceria",
    title: "Carrocería",
    position: [-0.1, 0.72, 0.94],
    services: [
      { key: "latoneria", label: "Latonería", hint: "Golpe o abolladura" },
      { key: "pintura", label: "Pintura", hint: "Rayón o pintura dañada" },
      { key: "polichado", label: "Polichado", hint: "Pintura opaca" },
    ],
  },
  {
    key: "bateria",
    title: "Batería y eléctrico",
    position: [1.85, 0.9, -0.45],
    services: [
      { key: "bateria", label: "Prueba / cambio de batería", hint: "Arranque débil" },
      { key: "electrico", label: "Revisión eléctrica", hint: "Fallas en luces o tablero" },
    ],
  },
];

export function findService(componentKey: string, serviceKey: string) {
  const component = COMPONENTS.find((c) => c.key === componentKey);
  const service = component?.services.find((s) => s.key === serviceKey);
  return component && service ? { component, service } : null;
}

export type OrderItem = { component: string; service: string; note: string };
