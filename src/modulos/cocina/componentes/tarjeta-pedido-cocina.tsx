"use client";

import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import { ChevronDown } from "lucide-react";
import { useId, useState } from "react";
import { BotonPrincipal, EtiquetaAlergia, Icono, Pastilla, Tarjeta } from "@/shared/componentes";
import { accionSiguiente, type PedidoCocina } from "../dominio/pedido-cocina";
import { textosCocina } from "./cocina.textos";
import { DetallePedidoCocina, ResumenPorcionesCocina } from "./detalle-pedido-cocina";

const textos = textosCocina;

export interface PropsTarjetaPedidoCocina {
  pedido: PedidoCocina;
  ocupado: boolean;
  alEmpezar: () => void;
  alMarcarListo: () => void;
  alVerEtiqueta: () => void;
}

export function TarjetaPedidoCocina({
  pedido,
  ocupado,
  alEmpezar,
  alMarcarListo,
  alVerEtiqueta,
}: PropsTarjetaPedidoCocina) {
  const [abierto, setAbierto] = useState(false);
  const idDetalle = useId();
  const accion = accionSiguiente(pedido.etapa);

  return (
    <Tarjeta component="article" relleno={2}>
      <Box sx={{ display: "grid", gap: 1 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap" }}>
          <Typography variant="h3" component="h3" sx={{ flex: 1 }}>
            {`${pedido.codigo} · ${pedido.franja}`}
          </Typography>
          <Pastilla variante="info">{textos.tarjeta.entrega[pedido.tipoEntrega]}</Pastilla>
        </Box>
        <Typography variant="textoTabla" component="p">
          {pedido.cliente}
        </Typography>
        <EtiquetaAlergia alergias={pedido.alergias} />
        <ResumenPorcionesCocina pedido={pedido} />
        <ButtonBase
          aria-expanded={abierto}
          aria-controls={idDetalle}
          onClick={() => setAbierto((actual) => !actual)}
          sx={{
            alignSelf: "start",
            minHeight: 44,
            gap: 0.5,
            fontWeight: 800,
            fontSize: 13,
            "&.Mui-focusVisible": { outline: "3px solid", outlineOffset: 2 },
          }}
        >
          {abierto ? textos.tarjeta.ocultarDetalle : textos.tarjeta.verDetalle}
          <Icono icono={ChevronDown} tamano={16} />
        </ButtonBase>
        <Box id={idDetalle} hidden={!abierto}>
          {abierto ? <DetallePedidoCocina pedido={pedido} /> : null}
        </Box>
        <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
          {accion === "empezar" ? (
            <BotonPrincipal tono="naranja" deshabilitado={ocupado} onClick={alEmpezar}>
              {textos.acciones.empezar}
              <Box component="span" sx={ocultoVisualmente}>{` ${pedido.codigo}`}</Box>
            </BotonPrincipal>
          ) : null}
          {accion === "listo" ? (
            <BotonPrincipal tono="hoja" deshabilitado={ocupado} onClick={alMarcarListo}>
              {textos.acciones.listo}
              <Box component="span" sx={ocultoVisualmente}>{` ${pedido.codigo}`}</Box>
            </BotonPrincipal>
          ) : null}
          {pedido.etapa === "listo_para_entregar" ? (
            <BotonPrincipal tono="bosque" onClick={alVerEtiqueta}>
              {textos.acciones.etiqueta}
              <Box component="span" sx={ocultoVisualmente}>{` ${pedido.codigo}`}</Box>
            </BotonPrincipal>
          ) : null}
        </Box>
      </Box>
    </Tarjeta>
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
