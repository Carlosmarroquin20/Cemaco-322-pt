import type { Sesion } from "../sesion";

export type Usuario = { id: string; correo: string; rol: Sesion["rol"]; suspendido: boolean };
