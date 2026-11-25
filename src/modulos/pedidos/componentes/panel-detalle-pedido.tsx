"use client";

import Box from "@mui/material/Box";
import Drawer from "@mui/material/Drawer";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";
import { X } from "lucide-react";
import { Icono } from "@/shared/componentes";
import { useDispositivo } from "@/shared/hooks";
import { colores, espacios } from "@/styles";
import { calcularEtapaPedido, type PedidoAdmin } from "../dominio/pedido";
import { DetallePedido } from "./detalle-pedido";
import { PastillaEtapa } from "./pastilla-etapa";
import { textosPedidos } from "./pedidos.textos";

const textos = textosPedidos.detalle;

export interface PropsPanelDetallePedido {
  pedido: PedidoAdmin | null;
  abierto: boolean;
  alCerrar: () => void;
}

export function PanelDetallePedido({ pedido, abierto, alCerrar }: PropsPanelDetallePedido) {
  const esMovil = useDispositivo() === "movil";

  return (
    <Drawer
      open={abierto && pedido !== null}
      onClose={alCerrar}
      slotProps={{
        paper: {
          role: "dialog",
          "aria-label": textos.panel,
          sx: { width: esMovil ? "100%" : espacios.anchos.panelDetalle, maxWidth: "100%" },
        },
      }}
    >
      {pedido ? (
        <Box
          sx={{
            minHeight: "100%",
            display: "flex",
            flexDirection: "column",
            gap: 2.25,
            px: { movil: 2.25, tablet: 3 },
            pt: { movil: 2.25, tablet: 2.75 },
            pb: { movil: 2.25, tablet: 2.75 },
          }}
        >
          <Box sx={{ display: "flex", alignItems: "flex-start", gap: 1.5 }}>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography
                variant="destacado"
                component="p"
                sx={{ color: colores.textoSuave, fontVariantNumeric: "tabular-nums" }}
              >
                {pedido.codigo}
              </Typography>
              <Typography variant="tituloPagina" component="h2">
                {pedido.cliente.nombre}
              </Typography>
            </Box>
            <PastillaEtapa etapa={calcularEtapaPedido(pedido)} />
            <IconButton
              onClick={alCerrar}
              aria-label={textos.cerrar}
              sx={{
                width: espacios.areaTactil,
                height: espacios.areaTactil,
                color: colores.verdeBosque,
                backgroundColor: colores.suave,
                "&:hover": { backgroundColor: colores.activoSuave },
              }}
            >
              <Icono icono={X} />
            </IconButton>
          </Box>
          <DetallePedido pedido={pedido} totalFijo />
        </Box>
      ) : null}
    </Drawer>
  );
}
