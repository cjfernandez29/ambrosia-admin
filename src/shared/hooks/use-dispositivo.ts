"use client";

import { useTheme } from "@mui/material/styles";
import useMediaQuery from "@mui/material/useMediaQuery";

export type Dispositivo = "movil" | "tablet" | "escritorio" | "escritorioAmplio";

export function useDispositivo(): Dispositivo {
  const tema = useTheme();
  const opciones = { noSsr: false, defaultMatches: false } as const;
  const esEscritorioAmplio = useMediaQuery(tema.breakpoints.up("escritorioAmplio"), opciones);
  const esEscritorio = useMediaQuery(tema.breakpoints.up("escritorio"), opciones);
  const esTablet = useMediaQuery(tema.breakpoints.up("tablet"), opciones);

  if (esEscritorioAmplio) return "escritorioAmplio";
  if (esEscritorio) return "escritorio";
  if (esTablet) return "tablet";
  return "movil";
}
