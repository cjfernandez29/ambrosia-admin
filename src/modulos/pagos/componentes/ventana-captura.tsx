"use client";

import Box from "@mui/material/Box";
import { BotonSecundario, Ventana } from "@/shared/componentes";
import { esCapturaSegura, type PagoPendiente } from "../dominio/pago";
import { textosPagos } from "./pagos.textos";

export interface PropsVentanaCaptura {
  pago: PagoPendiente | null;
  alCerrar: () => void;
}

export function VentanaCaptura({ pago, alCerrar }: PropsVentanaCaptura) {
  return (
    <Ventana
      abierta={pago !== null}
      alCerrar={alCerrar}
      titulo={pago ? textosPagos.captura.titulo(pago.codigo) : ""}
      forma="completa-en-movil"
      ancho={520}
      acciones={<BotonSecundario onClick={alCerrar}>{textosPagos.captura.cerrar}</BotonSecundario>}
    >
      {pago && esCapturaSegura(pago.capturaUrl) ? (
        <Box
          component="img"
          src={pago.capturaUrl}
          alt={textosPagos.tarjeta.altCaptura(pago.codigo)}
          sx={{ display: "block", width: "100%", maxHeight: "70dvh", objectFit: "contain" }}
        />
      ) : null}
    </Ventana>
  );
}
