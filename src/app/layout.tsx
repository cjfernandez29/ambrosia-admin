import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { ProveedoresApp } from "@/shared/providers/app-providers";
import { textosComunes } from "@/shared/textos/comunes.textos";
import { colores } from "@/styles";
import { fuenteNunito, fuenteOutfit } from "@/styles/fonts";
import "@/styles/globals.css";

export const metadata: Metadata = {
  title: textosComunes.nombreApp,
  description: textosComunes.descripcionApp,
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: colores.verdeBosque,
  width: "device-width",
  initialScale: 1,
};

export default function LayoutRaiz({ children }: { children: ReactNode }) {
  return (
    <html lang="es" className={`${fuenteOutfit.variable} ${fuenteNunito.variable}`}>
      <body>
        <ProveedoresApp>{children}</ProveedoresApp>
      </body>
    </html>
  );
}
