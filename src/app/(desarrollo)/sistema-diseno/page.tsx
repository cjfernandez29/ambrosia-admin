import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MuestraSistemaDiseno } from "./muestra-sistema-diseno";
import { textosSistemaDiseno } from "./sistema-diseno.textos";

export const metadata: Metadata = {
  title: textosSistemaDiseno.metadataTitulo,
};

export default function PaginaSistemaDiseno() {
  if (process.env.NODE_ENV === "production") notFound();
  return <MuestraSistemaDiseno />;
}
