"use client";

import { BotonPrincipal } from "./boton-principal";
import { BotonSecundario } from "./boton-secundario";
import { Ventana } from "./ventana";

export interface PropsConfirmacion {
  abierta: boolean;
  titulo: string;
  texto: string;
  confirmar: string;
  cancelar: string;
  alConfirmar: () => void;
  alCancelar: () => void;
  confirmando?: boolean;
}

export function Confirmacion({
  abierta,
  titulo,
  texto,
  confirmar,
  cancelar,
  alConfirmar,
  alCancelar,
  confirmando = false,
}: PropsConfirmacion) {
  return (
    <Ventana
      abierta={abierta}
      alCerrar={alCancelar}
      titulo={titulo}
      subtitulo={texto}
      ancho={460}
      acciones={
        <>
          <BotonSecundario onClick={alCancelar} autoFocus>
            {cancelar}
          </BotonSecundario>
          <BotonPrincipal onClick={alConfirmar} cargando={confirmando}>
            {confirmar}
          </BotonPrincipal>
        </>
      }
    />
  );
}
