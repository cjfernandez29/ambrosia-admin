import Box from "@mui/material/Box";
import Link from "@mui/material/Link";
import Typography from "@mui/material/Typography";
import type { LucideIcon } from "lucide-react";
import { colores, espacios, radios, sombras } from "@/styles";
import { Icono, type ColorIcono } from "./icono";

export type TonoIndicador = "hoja" | "miel" | "destacado";

export interface PropsTarjetaIndicador {
  icono: LucideIcon;
  etiqueta: string;
  valor: string;
  detalle?: string;
  enlace?: { texto: string; href: string };
  tono?: TonoIndicador;
}

const estilosTono: Record<
  TonoIndicador,
  { fondoMosaico: string; icono: ColorIcono; fondo: string; texto: string; suave: string }
> = {
  hoja: {
    fondoMosaico: colores.fondoVerdeClaro,
    icono: "iconoHoja",
    fondo: colores.superficie,
    texto: colores.verdeBosque,
    suave: colores.textoSuave,
  },
  miel: {
    fondoMosaico: colores.fondoMiel,
    icono: "iconoMiel",
    fondo: colores.superficie,
    texto: colores.verdeBosque,
    suave: colores.textoSuave,
  },
  destacado: {
    fondoMosaico: colores.fondoIconoMiel,
    icono: "miel",
    fondo: colores.verdeBosque,
    texto: colores.blanco,
    suave: colores.textoSobreVerde,
  },
};

export function TarjetaIndicador({
  icono,
  etiqueta,
  valor,
  detalle,
  enlace,
  tono = "hoja",
}: PropsTarjetaIndicador) {
  const estilo = estilosTono[tono];
  const destacado = tono === "destacado";

  return (
    <Box
      component="section"
      aria-label={etiqueta}
      sx={{
        p: { movil: 1.5, tablet: 2.25 },
        borderRadius: `${radios.tarjeta}px`,
        backgroundColor: estilo.fondo,
        color: estilo.texto,
        border: destacado ? "none" : `1px solid ${colores.borde}`,
        boxShadow: destacado ? sombras.indicadorDestacado : sombras.tarjeta,
        display: "flex",
        flexDirection: { movil: "column", tablet: "row" },
        gap: { movil: 1, tablet: 1.75 },
        minWidth: 0,
      }}
    >
      <Box
        aria-hidden
        sx={{
          width: { movil: 36, tablet: espacios.anchos.mosaicoIcono },
          height: { movil: 36, tablet: espacios.anchos.mosaicoIcono },
          borderRadius: `${radios.mosaicoIcono}px`,
          backgroundColor: estilo.fondoMosaico,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
        }}
      >
        <Icono icono={icono} tamano={22} color={estilo.icono} />
      </Box>
      <Box sx={{ display: "flex", flexDirection: "column", minWidth: 0, flex: 1 }}>
        <Typography variant="etiquetaAdmin" component="p" sx={{ color: estilo.suave }}>
          {etiqueta}
        </Typography>
        <Typography variant="cifraIndicador" component="p" sx={{ mt: 0.25 }}>
          {valor}
        </Typography>
        {detalle ? (
          <Typography variant="etiqueta" component="p" sx={{ color: estilo.suave }}>
            {detalle}
          </Typography>
        ) : null}
        {enlace ? (
          <Link
            href={enlace.href}
            variant="etiqueta"
            sx={{ color: destacado ? colores.miel : colores.verdeTexto, fontWeight: 800 }}
          >
            {enlace.texto}
          </Link>
        ) : null}
      </Box>
    </Box>
  );
}
