"use client";

import Box from "@mui/material/Box";
import type { LucideIcon } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import { tintesPlatos } from "@/styles";
import { Icono } from "./icono";

export type TintePlato = keyof typeof tintesPlatos;

export interface PropsImagenConRespaldo {
  src?: string | null;
  alt: string;
  icono: LucideIcon;
  tinte: TintePlato;
  alto: number;
  tamanos?: string;
}

export function ImagenConRespaldo({
  src,
  alt,
  icono,
  tinte,
  alto,
  tamanos = "100vw",
}: PropsImagenConRespaldo) {
  const [srcFallido, setSrcFallido] = useState<string | null>(null);
  const mostrarFoto = Boolean(src) && src !== srcFallido;

  return (
    <Box
      sx={{
        position: "relative",
        width: "100%",
        height: alto,
        overflow: "hidden",
        backgroundColor: tintesPlatos[tinte],
        display: "grid",
        placeItems: "center",
      }}
    >
      {mostrarFoto && src ? (
        <Image
          src={src}
          alt={alt}
          fill
          sizes={tamanos}
          style={{ objectFit: "cover" }}
          onError={() => setSrcFallido(src)}
        />
      ) : (
        <Box sx={{ opacity: 0.7, lineHeight: 0 }}>
          <Icono icono={icono} tamano={Math.round(alto * 0.4)} color="verdeBosque" etiqueta={alt} />
        </Box>
      )}
    </Box>
  );
}
