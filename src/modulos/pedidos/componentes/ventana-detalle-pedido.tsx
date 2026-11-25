"use client";

import Box from "@mui/material/Box";
import Skeleton from "@mui/material/Skeleton";
import { PackageX } from "lucide-react";
import { EstadoError, EstadoVacio, Ventana } from "@/shared/componentes";
import { ErrorNoEncontrado } from "@/shared/infraestructura/errors";
import { espacios } from "@/styles";
import { calcularEtapaPedido } from "../dominio/pedido";
import { DetallePedido } from "./detalle-pedido";
import { usePedido } from "./hooks/use-pedidos";
import { PastillaEtapa } from "./pastilla-etapa";
import { textosPedidos } from "./pedidos.textos";

const textos = textosPedidos.detalle;

export interface PropsVentanaDetallePedido {
  pedidoId: string | null;
  codigo?: string;
  alCerrar: () => void;
}

function ContenidoVentana({ pedidoId }: { pedidoId: string }) {
  const consulta = usePedido(pedidoId);

  if (consulta.isPending) {
    return <Skeleton variant="rounded" height={360} role="status" aria-label={textos.cargando} />;
  }
  if (consulta.error instanceof ErrorNoEncontrado) {
    return (
      <EstadoVacio
        icono={PackageX}
        titulo={textos.noEncontrado.titulo}
        texto={textos.noEncontrado.texto}
      />
    );
  }
  if (consulta.isError) {
    return (
      <EstadoError
        titulo={textos.errorCarga.titulo}
        texto={textos.errorCarga.texto}
        alReintentar={() => void consulta.refetch()}
      />
    );
  }
  return (
    <Box sx={{ display: "grid", gap: 2 }}>
      <Box>
        <PastillaEtapa etapa={calcularEtapaPedido(consulta.data)} />
      </Box>
      <DetallePedido pedido={consulta.data} />
    </Box>
  );
}

export function VentanaDetallePedido({ pedidoId, codigo, alCerrar }: PropsVentanaDetallePedido) {
  return (
    <Ventana
      abierta={pedidoId !== null}
      alCerrar={alCerrar}
      titulo={codigo ? textos.titulo(codigo) : textos.panel}
      forma="completa-en-movil"
      ancho={espacios.anchos.panelDetalle}
    >
      {pedidoId ? <ContenidoVentana pedidoId={pedidoId} /> : null}
    </Ventana>
  );
}
