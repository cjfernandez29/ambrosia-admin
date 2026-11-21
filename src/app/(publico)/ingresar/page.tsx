import type { Metadata } from "next";
import { PantallaIngreso, textosAutenticacion } from "@/modulos/autenticacion";

export const metadata: Metadata = {
  title: textosAutenticacion.metadata.ingresar,
};

export default function PaginaIngresar() {
  return <PantallaIngreso />;
}
