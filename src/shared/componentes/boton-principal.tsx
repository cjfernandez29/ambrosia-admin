import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import type { LucideIcon } from "lucide-react";
import type { MouseEventHandler, ReactNode } from "react";
import { Icono } from "./icono";

export interface PropsBoton {
  children: ReactNode;
  icono?: LucideIcon;
  cargando?: boolean;
  deshabilitado?: boolean;
  anchoCompleto?: boolean;
  href?: string;
  onClick?: MouseEventHandler<HTMLButtonElement | HTMLAnchorElement>;
  type?: "button" | "submit" | "reset";
  autoFocus?: boolean;
}

export type TonoBoton = "naranja" | "hoja" | "bosque";

const COLOR_DE_TONO = {
  naranja: "primary",
  hoja: "success",
  bosque: "secondary",
} as const;

interface PropsBotonMarca extends PropsBoton {
  variante: "contained" | "outlined";
  tono?: TonoBoton;
}

export interface PropsBotonPrincipal extends PropsBoton {
  tono?: TonoBoton;
}

export function BotonMarca({
  variante,
  tono = "naranja",
  children,
  icono,
  cargando = false,
  deshabilitado = false,
  anchoCompleto = false,
  href,
  onClick,
  type = "button",
  autoFocus,
}: PropsBotonMarca) {
  const inicio = cargando ? (
    <CircularProgress size={20} color="inherit" aria-hidden />
  ) : icono ? (
    <Icono icono={icono} />
  ) : undefined;

  return (
    <Button
      variant={variante}
      color={COLOR_DE_TONO[tono]}
      size="large"
      fullWidth={anchoCompleto}
      startIcon={inicio}
      disabled={deshabilitado || cargando}
      aria-busy={cargando || undefined}
      autoFocus={autoFocus}
      onClick={onClick}
      {...(href ? { href } : { type })}
    >
      {children}
    </Button>
  );
}

export function BotonPrincipal(props: PropsBotonPrincipal) {
  return <BotonMarca variante="contained" {...props} />;
}
