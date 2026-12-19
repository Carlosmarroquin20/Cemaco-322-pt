import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { connection } from "next/server";
import type { ReactNode } from "react";
import "./globals.css";

// La de Cemaco, Helvetica Neue, es de pago. Next.js descarga esta al compilar y la sirve desde el mismo
// dominio: el navegador nunca se conecta con Google.
const inter = Inter({ subsets: ["latin"] });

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
