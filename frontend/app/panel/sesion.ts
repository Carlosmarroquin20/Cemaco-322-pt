import { consultar } from "./consultar";

export type Sesion = { correo: string; rol: "Administrador" | "Colaborador" };

/** Cada página del panel la llama: un layout no se vuelve a ejecutar al navegar entre páginas. */
export const exigirSesion = () => consultar<Sesion>("/sesion");
