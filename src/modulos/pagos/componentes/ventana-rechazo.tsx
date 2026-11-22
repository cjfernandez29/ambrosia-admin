"use client";

import { useState } from "react";
import { BotonPrincipal, BotonSecundario, CampoTexto, Ventana } from "@/shared/componentes";
import { LONGITUD_MAXIMA_MOTIVO, type PagoPendiente } from "../dominio/pago";
import { textosPagos } from "./pagos.textos";

const textos = textosPagos.rechazo;

export interface PropsVentanaRechazo {
  pago: PagoPendiente | null;
  rechazando: boolean;
  alConfirmar: (motivo: string) => void;
  alCancelar: () => void;
}

export function VentanaRechazo({ pago, rechazando, alConfirmar, alCancelar }: PropsVentanaRechazo) {
  const [motivo, setMotivo] = useState("");

  function cancelar() {
    setMotivo("");
    alCancelar();
  }

  return (
    <Ventana
      abierta={pago !== null}
      alCerrar={cancelar}
      titulo={textos.titulo}
      subtitulo={pago ? textos.texto(pago.codigo) : undefined}
      ancho={500}
      acciones={
        <>
          <BotonSecundario autoFocus onClick={cancelar}>
            {textos.cancelar}
          </BotonSecundario>
          <BotonPrincipal
            cargando={rechazando}
            onClick={() => {
              alConfirmar(motivo.trim());
              setMotivo("");
            }}
          >
            {textos.confirmar}
          </BotonPrincipal>
        </>
      }
    >
      <CampoTexto
        label={textos.motivo}
        value={motivo}
        onChange={(evento) => setMotivo(evento.target.value)}
        longitudMaxima={LONGITUD_MAXIMA_MOTIVO}
        contador
        multiline
        minRows={2}
        fullWidth
      />
    </Ventana>
  );
}
