import Box from "@mui/material/Box";
import { TriangleAlert } from "lucide-react";
import { colores, familias, radios } from "@/styles";
import { textosComponentes } from "./componentes.textos";
import { Icono } from "./icono";

export interface PropsEtiquetaAlergia {
  alergias: readonly string[];
}

export function EtiquetaAlergia({ alergias }: PropsEtiquetaAlergia) {
  const lista = alergias.map((alergia) => alergia.trim()).filter(Boolean);
  if (lista.length === 0) return null;

  return (
    <Box
      component="span"
      sx={{
        display: "inline-flex",
        alignItems: "center",
        gap: 0.625,
        px: 1.125,
        py: 0.5,
        borderRadius: `${radios.chip}px`,
        backgroundColor: colores.fondoAlerta,
        color: colores.textoAlerta,
        fontFamily: familias.texto,
        fontSize: 12,
        fontWeight: 800,
        lineHeight: 1.3,
      }}
    >
      <Icono icono={TriangleAlert} tamano={14} />
      {`${textosComponentes.etiquetaAlergia.prefijo} ${lista.join(", ")}`}
    </Box>
  );
}
