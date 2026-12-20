import type { Metadata } from "next";
import localFont from "next/font/local";
import { connection } from "next/server";
import type { ReactNode } from "react";
import "./globals.css";

// La de Cemaco, Helvetica Neue, es de pago. Esta es libre y está en el proyecto: compilar no depende de
// Google y el navegador nunca se conecta con él.
const inter = localFont({ src: "./inter/inter-latin.woff2", weight: "100 900" });

export const metadata: Metadata = {
  title: "Cemaco 322 PT",
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  // Ninguna página se genera al compilar: la CSP necesita un nonce nuevo en cada petición.
  await connection();

  return (
    <html lang="es-GT">
      <body className={inter.className}>{children}</body>
    </html>
  );
}
