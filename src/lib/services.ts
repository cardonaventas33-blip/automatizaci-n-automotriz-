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
    position: [1.25, 0.38, 1.12],
    services: [
      { key: "balanceo", label: "Rotación y balanceo", hint: "Desgaste irregular o vibración" },
      { key: "cambio_llantas", label: "Cambio de llantas", hint: "Labrado bajo el mínimo" },
      { key: "alineacion", label: "Alineación", hint: "El carro se va hacia un lado" },
    ],
  },
  {
    key: "rines",
    title: "Rines",
    position: [1.25, 0.38, 1.18],
    services: [
      { key: "reparar_rin", label: "Reparación de rin", hint: "Rin torcido, golpeado o fisurado" },
      { key: "pintura_rines", label: "Pintura / restauración de rines", hint: "Rayones o pintura pelada" },
      { key: "cambio_rines", label: "Cambio de rines", hint: "Daño irreparable o mejora estética" },
      { key: "valvulas", label: "Cambio de válvulas", hint: "La llanta pierde aire por el rin" },
    ],
  },
  {
    key: "frenos",
    title: "Frenos",
    position: [-1.55, 0.38, 1.12],
    services: [
      { key: "pastillas", label: "Cambio de pastillas", hint: "Ruido o pedal largo" },
      { key: "discos", label: "Rectificar discos", hint: "Vibración al frenar" },
      { key: "liquido_frenos", label: "Cambio de líquido", hint: "Líquido oscuro o bajo" },
    ],
  },
  {
    key: "motor",
    title: "Motor",
    position: [1.6, 0.82, 0],
    services: [
      { key: "aceite", label: "Aceite y filtros", hint: "Mantenimiento preventivo" },
      { key: "revision_motor", label: "Revisión general del motor", hint: "Ruidos, testigo encendido" },
      { key: "refrigeracion", label: "Sistema de refrigeración", hint: "Temperatura alta o fugas" },
    ],
  },
  {
    key: "iluminacion",
    title: "Iluminación",
    position: [1.95, 0.66, 0.72],
    services: [
      { key: "ajuste_faros", label: "Ajuste de farolas", hint: "Luz desalineada" },
      { key: "bombillos", label: "Cambio de bombillos", hint: "Luz fundida o débil" },
    ],
  },
  {
    key: "vidrios",
    title: "Vidrios",
    position: [0.45, 1.0, 0],
    services: [
      { key: "parabrisas", label: "Parabrisas", hint: "Fisura o impacto" },
      { key: "plumillas", label: "Cambio de plumillas", hint: "Barren mal o hacen ruido" },
    ],
  },
  {
    key: "carroceria",
    title: "Carrocería",
    position: [-0.05, 0.6, 1.22],
    services: [
      { key: "latoneria", label: "Latonería", hint: "Golpe o abolladura" },
      { key: "pintura", label: "Pintura", hint: "Rayón o pintura dañada" },
      { key: "polichado", label: "Polichado", hint: "Pintura opaca" },
    ],
  },
  {
    key: "bateria",
    title: "Batería y eléctrico",
    position: [1.55, 0.78, -0.5],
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
