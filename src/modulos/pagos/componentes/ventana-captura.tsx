"use client";

import Box from "@mui/material/Box";
import Skeleton from "@mui/material/Skeleton";
import { BotonSecundario, EstadoError, Ventana } from "@/shared/componentes";
import { esCapturaSegura } from "../dominio/pago";
import { useCapturaPago } from "./hooks/use-pagos";
import { textosPagos } from "./pagos.textos";

export interface PagoAmpliado {
  pedidoId: string;
  codigo: string;
}

export interface PropsVentanaCaptura {
  pago: PagoAmpliado | null;
  alCerrar: () => void;
}

export function VentanaCaptura({ pago, alCerrar }: PropsVentanaCaptura) {
  const consulta = useCapturaPago(pago?.pedidoId ?? null);
  const captura = consulta.data ?? null;

  return (
    <Ventana
      abierta={pago !== null}
      alCerrar={alCerrar}
      titulo={pago ? textosPagos.captura.titulo(pago.codigo) : ""}
      forma="completa-en-movil"
      ancho={520}
      acciones={<BotonSecundario onClick={alCerrar}>{textosPagos.captura.cerrar}</BotonSecundario>}
    >
      {pago && consulta.isPending ? (
        <Skeleton
          variant="rounded"
          height={420}
          role="status"
          aria-label={textosPagos.captura.cargando}
        />
      ) : null}
      {pago && consulta.isError ? (
        <EstadoError
          texto={textosPagos.captura.error}
          alReintentar={() => void consulta.refetch()}
        />
      ) : null}
      {pago && esCapturaSegura(captura) ? (
        <Box
          component="img"
          src={captura}
          alt={textosPagos.tarjeta.altCaptura(pago.codigo)}
          loading="lazy"
          decoding="async"
          sx={{ display: "block", width: "100%", maxHeight: "70dvh", objectFit: "contain" }}
        />
      ) : null}
    </Ventana>
  );
}
