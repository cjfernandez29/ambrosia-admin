"use client";

import { useCerrarSesion } from "@/modulos/autenticacion";
import { Confirmacion } from "@/shared/componentes";
import { textosNavegacion } from "./navegacion.textos";

const textos = textosNavegacion.cerrarSesion;

export interface PropsConfirmacionCerrarSesion {
  abierta: boolean;
  alCancelar: () => void;
}

export function ConfirmacionCerrarSesion({ abierta, alCancelar }: PropsConfirmacionCerrarSesion) {
  const { cerrarSesion, cerrando } = useCerrarSesion();

  return (
    <Confirmacion
      abierta={abierta}
      titulo={textos.titulo}
      texto={textos.texto}
      confirmar={textos.confirmar}
      cancelar={textos.cancelar}
      confirmando={cerrando}
      alConfirmar={cerrarSesion}
      alCancelar={alCancelar}
    />
  );
}
