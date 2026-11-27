"use client";

import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { ReceiptText } from "lucide-react";
import { BotonPrincipal, BotonSecundario, Tarjeta } from "@/shared/componentes";
import { formatearPrecio } from "@/shared/utils/currency";
import { formatearHoraLima } from "@/shared/utils/dates";
import type { PagoPendiente } from "../dominio/pago";
import { textosPagos } from "./pagos.textos";

const textos = textosPagos.tarjeta;

export interface PropsTarjetaPagoPendiente {
  pago: PagoPendiente;
  ocupado: boolean;
  confirmando: boolean;
  alAmpliar: () => void;
  alConfirmar: () => void;
  alRechazar: () => void;
}

function Dato({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  return (
    <Box sx={{ display: "grid", gap: 0.25 }}>
      <Typography variant="etiquetaAdmin" component="dt">
        {etiqueta}
      </Typography>
      <Typography variant="textoTabla" component="dd" sx={{ m: 0, fontWeight: 700 }}>
        {valor}
      </Typography>
    </Box>
  );
}

export function TarjetaPagoPendiente({
  pago,
  ocupado,
  confirmando,
  alAmpliar,
  alConfirmar,
  alRechazar,
}: PropsTarjetaPagoPendiente) {
  return (
    <Tarjeta component="article">
      <Box sx={{ display: "grid", gap: 1.5 }}>
        <Box sx={{ display: "flex", justifyContent: "space-between", gap: 1 }}>
          <Typography variant="h3" component="h3">
            {pago.cliente}
          </Typography>
          <Typography variant="etiqueta" component="span">
            {formatearHoraLima(new Date(pago.hora))}
          </Typography>
        </Box>
        <Box sx={{ display: "flex", gap: 2, alignItems: "flex-start", flexWrap: "wrap" }}>
          <Box sx={{ display: "grid", gap: 0.5, flexShrink: 0 }}>
            <Typography variant="etiquetaAdmin" component="p">
              {textos.capturaEtiqueta}
            </Typography>
            {pago.tieneCaptura ? (
              <BotonSecundario icono={ReceiptText} onClick={alAmpliar}>
                {textos.verCaptura}
                <Box component="span" sx={visualmenteOculto}>
                  {` ${pago.codigo}`}
                </Box>
              </BotonSecundario>
            ) : (
              <Typography variant="cuerpo" component="p">
                {textos.sinCaptura}
              </Typography>
            )}
          </Box>
          <Box
            component="dl"
            sx={{
              m: 0,
              flex: "1 1 160px",
              minWidth: 0,
              display: "grid",
              gap: 1.25,
              alignContent: "start",
            }}
          >
            <Dato etiqueta={textos.plato} valor={pago.plato} />
            <Dato etiqueta={textos.metodo} valor={textosPagos.metodos[pago.metodo]} />
            <Dato etiqueta={textos.monto} valor={formatearPrecio(pago.montoCentimos)} />
            <Dato etiqueta={textos.pedido} valor={pago.codigo} />
          </Box>
        </Box>
        <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
          <BotonPrincipal cargando={confirmando} deshabilitado={ocupado} onClick={alConfirmar}>
            {textos.confirmar}
            <Box component="span" sx={visualmenteOculto}>
              {` ${pago.codigo}`}
            </Box>
          </BotonPrincipal>
          <BotonSecundario deshabilitado={ocupado} onClick={alRechazar}>
            {textos.rechazar}
            <Box component="span" sx={visualmenteOculto}>
              {` ${pago.codigo}`}
            </Box>
          </BotonSecundario>
        </Box>
      </Box>
    </Tarjeta>
  );
}

const visualmenteOculto = {
  position: "absolute",
  width: 1,
  height: 1,
  overflow: "hidden",
  clip: "rect(0 0 0 0)",
  whiteSpace: "nowrap",
} as const;
