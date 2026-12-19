import type { Metadata } from "next";
import { connection } from "next/server";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Cemaco 322 PT",
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  // Ninguna página se genera al compilar: la CSP necesita un nonce nuevo en cada petición.
  await connection();

  return (
    <html lang="es-GT">
      <body>{children}</body>
    </html>
  );
}
