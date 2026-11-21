import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { colores, radios } from "@/styles";
import { Icono, type ColorIcono } from "./icono";

export type VarianteBloqueAviso = "aviso" | "suave" | "punteado";

export interface PropsBloqueAviso {
  variante?: VarianteBloqueAviso;
  icono?: LucideIcon;
  titulo?: string;
  children: ReactNode;
}

const estilos: Record<VarianteBloqueAviso, { caja: Record<string, string>; icono: ColorIcono }> = {
  aviso: {
    caja: { backgroundColor: colores.avisoFondo, border: `1px solid ${colores.avisoBorde}` },
    icono: "iconoMiel",
  },
  suave: {
    caja: { backgroundColor: colores.suave, border: `1px solid ${colores.borde}` },
    icono: "verdeTexto",
  },
  punteado: {
    caja: { backgroundColor: "transparent", border: `1.5px dashed ${colores.bordeCampo}` },
    icono: "verdeTexto",
  },
};

export function BloqueAviso({ variante = "aviso", icono, titulo, children }: PropsBloqueAviso) {
  const estilo = estilos[variante];

  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "flex-start",
        gap: 1.5,
        p: 2,
        borderRadius: `${radios.campo}px`,
        color: colores.verdeBosque,
        ...estilo.caja,
      }}
    >
      {icono ? (
        <Box sx={{ lineHeight: 0, pt: 0.25, flexShrink: 0 }}>
          <Icono icono={icono} color={estilo.icono} />
        </Box>
      ) : null}
      <Box sx={{ flex: 1, minWidth: 0 }}>
        {titulo ? (
          <Typography variant="destacado" component="p" sx={{ mb: 0.25 }}>
            {titulo}
          </Typography>
        ) : null}
        <Typography variant="cuerpo" component="div">
          {children}
        </Typography>
      </Box>
    </Box>
  );
}
