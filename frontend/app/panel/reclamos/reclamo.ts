import type { Reclamo } from "../../reclamos";

/** El responsable es el correo de la última persona que lo atendió; nulo mientras siga abierto. */
export type ReclamoDelPanel = Reclamo & { recibe: string; responsable: string | null };
