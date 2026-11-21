import Button from "@mui/material/Button";
import { ChevronLeft } from "lucide-react";
import type { ReactNode } from "react";
import { Icono } from "./icono";

export interface PropsBotonVolver {
  href: string;
  children: ReactNode;
}

export function BotonVolver({ href, children }: PropsBotonVolver) {
  return (
    <Button
      variant="text"
      href={href}
      startIcon={<Icono icono={ChevronLeft} />}
      sx={{ alignSelf: "flex-start", paddingInline: 1 }}
    >
      {children}
    </Button>
  );
}
