"use client";

import { useTheme } from "@mui/material/styles";
import useMediaQuery from "@mui/material/useMediaQuery";
import { anchoMenuLateralFijo } from "@/styles";

export function useMenuLateralFijo(): boolean {
  const tema = useTheme();
  return useMediaQuery(tema.breakpoints.up(anchoMenuLateralFijo), {
    noSsr: false,
    defaultMatches: false,
  });
}
