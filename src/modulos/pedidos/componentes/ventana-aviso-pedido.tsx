"use client";

import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { Ventana } from "@/shared/componentes";
import { colores, espacios } from "@/styles";
import type { PedidoAdmin } from "../dominio/pedido";
import { textosPedidos } from "./pedidos.textos";

const textos = textosPedidos.aviso;

export type TipoAvisoPedido = "alergias" | "nota";

export interface AvisoPedido {
  tipo: TipoAvisoPedido;
  pedido: PedidoAdmin;
}

export function VentanaAvisoPedido({
  aviso,
  abierta,
  alCerrar,
}: {
  aviso: AvisoPedido | null;
  abierta: boolean;
  alCerrar: () => void;
}) {
  const pedido = aviso?.pedido;

  return (
    <Ventana
      abierta={abierta && aviso !== null}
      alCerrar={alCerrar}
      forma="hoja-en-movil"
      ancho={espacios.anchos.ventanaAviso}
      titulo={aviso?.tipo === "nota" ? textos.tituloNota : textos.tituloAlergias}
      subtitulo={pedido ? textos.subtitulo(pedido.codigo, pedido.cliente.nombre) : undefined}
    >
      {aviso?.tipo === "alergias" ? (
        <Box component="ul" sx={{ m: 0, pl: 2.5, display: "grid", gap: 0.75 }}>
          {aviso.pedido.alergias.map((alergia) => (
            <Typography
              key={alergia}
              component="li"
              variant="cuerpo"
              sx={{ color: colores.textoAlerta, fontWeight: 800 }}
            >
              {alergia}
            </Typography>
          ))}
        </Box>
      ) : null}
      {aviso?.tipo === "nota" ? (
        <Typography variant="cuerpo" component="p" sx={{ whiteSpace: "pre-line" }}>
          {aviso.pedido.nota}
        </Typography>
      ) : null}
    </Ventana>
  );
}
