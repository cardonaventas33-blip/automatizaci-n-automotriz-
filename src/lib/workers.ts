export type Trade = "tecnico" | "lavador";
export type Worker = { id: string; name: string; trade: Trade; active: boolean };

export const TRADE_LABEL: Record<Trade, string> = { tecnico: "Técnico", lavador: "Lavador" };
