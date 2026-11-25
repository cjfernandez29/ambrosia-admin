import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import type { ItemPorcion, PedidoCocina } from "../dominio/pedido-cocina";
import { textosCocina } from "./cocina.textos";

const textos = textosCocina.tarjeta;

function Fila({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  return (
    <Box sx={{ display: "flex", justifyContent: "space-between", gap: 1 }}>
      <Typography variant="etiquetaAdmin" component="dt">
        {etiqueta}
      </Typography>
      <Typography
        variant="textoTabla"
        component="dd"
        sx={{ m: 0, fontWeight: 700, textAlign: "right" }}
      >
        {valor}
      </Typography>
    </Box>
  );
}

export function textoGramos(item: ItemPorcion | null): string {
  return `${item?.nombre ?? textos.ninguno} · ${textos.gramos(item?.gramos ?? 0)}`;
}

export function textoMililitros(item: ItemPorcion | null): string {
  return `${item?.nombre ?? textos.ninguno} · ${textos.mililitros(item?.gramos ?? 0)}`;
}

export function ResumenPorcionesCocina({ pedido }: { pedido: PedidoCocina }) {
  return (
    <Box component="dl" aria-label={textos.porciones} sx={{ m: 0, display: "grid", gap: 0.5 }}>
      <Fila etiqueta={textos.plato} valor={textoGramos(pedido.plato)} />
      <Fila etiqueta={textos.carbohidratos} valor={textoGramos(pedido.carbohidrato)} />
      <Fila etiqueta={textos.bebida} valor={textoMililitros(pedido.bebida)} />
      <Fila etiqueta={textos.ensalada} valor={textoGramos(pedido.ensalada)} />
    </Box>
  );
}

export function DetallePedidoCocina({ pedido }: { pedido: PedidoCocina }) {
  return (
    <Box component="dl" sx={{ m: 0, display: "grid", gap: 0.75 }}>
      <Fila etiqueta={textos.cubiertos} valor={pedido.cubiertos ? textos.si : textos.no} />
      <Fila
        etiqueta={textos.alergias}
        valor={pedido.alergias.length > 0 ? pedido.alergias.join(", ") : textos.ninguna}
      />
      <Fila etiqueta={textos.notas} valor={pedido.nota ?? textos.ninguna} />
    </Box>
  );
}
