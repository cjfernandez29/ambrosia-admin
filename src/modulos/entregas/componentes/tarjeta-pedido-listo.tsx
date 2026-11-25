"use client";

import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { BotonPrincipal, Pastilla, Tarjeta } from "@/shared/componentes";
import type { PedidoListo } from "../dominio/entrega";
import { textosEntregas } from "./entregas.textos";

const textos = textosEntregas.asignar.tarjeta;

export interface PropsTarjetaPedidoListo {
  pedido: PedidoListo;
  ocupado: boolean;
  alEntregaDirecta: () => void;
  alDelivery: () => void;
}

function Dato({ etiqueta, valor }: { etiqueta: string; valor: string | null }) {
  return (
    <Box sx={{ display: "grid", gap: 0.25 }}>
      <Typography variant="etiquetaAdmin" component="dt">
        {etiqueta}
      </Typography>
      <Typography variant="textoTabla" component="dd" sx={{ m: 0, fontWeight: 700 }}>
        {valor ?? textos.sinDato}
      </Typography>
    </Box>
  );
}

const ocultoVisualmente = {
  position: "absolute",
  width: 1,
  height: 1,
  overflow: "hidden",
  clip: "rect(0 0 0 0)",
  whiteSpace: "nowrap",
} as const;

export function TarjetaPedidoListo({
  pedido,
  ocupado,
  alEntregaDirecta,
  alDelivery,
}: PropsTarjetaPedidoListo) {
  return (
    <Tarjeta component="article">
      <Box sx={{ display: "grid", gap: 1.25 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap" }}>
          <Typography variant="h3" component="h3" sx={{ flex: 1 }}>
            {`${pedido.codigo} · ${pedido.franja}`}
          </Typography>
          <Pastilla variante="info">{textos.entrega[pedido.tipoEntrega]}</Pastilla>
        </Box>
        <Typography variant="cuerpo" component="p" sx={{ fontWeight: 700 }}>
          {pedido.cliente}
        </Typography>
        <Box component="dl" sx={{ m: 0, display: "grid", gap: 1 }}>
          <Dato etiqueta={textos.plato} valor={pedido.plato} />
          <Dato etiqueta={textos.direccion} valor={pedido.direccion} />
          <Dato etiqueta={textos.referencia} valor={pedido.referencia} />
          <Dato etiqueta={textos.nota} valor={pedido.nota} />
        </Box>
        <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
          {pedido.tipoEntrega === "recojo" ? (
            <BotonPrincipal deshabilitado={ocupado} onClick={alEntregaDirecta}>
              {textos.entregaDirecta}
              <Box component="span" sx={ocultoVisualmente}>{` ${pedido.codigo}`}</Box>
            </BotonPrincipal>
          ) : (
            <BotonPrincipal deshabilitado={ocupado} onClick={alDelivery}>
              {textos.delivery}
              <Box component="span" sx={ocultoVisualmente}>{` ${pedido.codigo}`}</Box>
            </BotonPrincipal>
          )}
        </Box>
      </Box>
    </Tarjeta>
  );
}
