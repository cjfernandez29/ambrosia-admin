import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { colores } from "@/styles";
import { PlatoKcal } from "./plato-kcal";

export interface PropsEstadoVacio {
  icono: LucideIcon;
  titulo: string;
  texto?: string;
  accion?: ReactNode;
}

export function EstadoVacio({ icono, titulo, texto, accion }: PropsEstadoVacio) {
  return (
    <Stack spacing={1.5} sx={{ alignItems: "center", textAlign: "center", py: 5, px: 2 }}>
      <PlatoKcal tamano={84} icono={icono} />
      <Typography variant="h2" component="h2" sx={{ pt: 1 }}>
        {titulo}
      </Typography>
      {texto ? (
        <Typography variant="cuerpo" sx={{ color: colores.textoSuave, maxWidth: 420 }}>
          {texto}
        </Typography>
      ) : null}
      {accion ? <Stack sx={{ pt: 1 }}>{accion}</Stack> : null}
    </Stack>
  );
}
