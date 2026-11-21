import { Clock } from "lucide-react";
import type { ReactNode } from "react";
import { textosComponentes } from "./componentes.textos";
import { ContenedorPantalla } from "./contenedor-pantalla";
import { EncabezadoAdmin } from "./encabezado-admin";
import { EstadoVacio } from "./estado-vacio";

const textos = textosComponentes.pantallaPendiente;

export interface PropsPantallaPendiente {
  titulo: string;
  encabezado?: ReactNode;
}

export function PantallaPendiente({ titulo, encabezado }: PropsPantallaPendiente) {
  return (
    <ContenedorPantalla>
      {encabezado ?? <EncabezadoAdmin titulo={titulo} />}
      <EstadoVacio icono={Clock} titulo={textos.titulo} texto={textos.texto} />
    </ContenedorPantalla>
  );
}
