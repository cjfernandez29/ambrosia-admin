"use client";

import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import { ChevronDown, ChevronUp } from "lucide-react";
import { useState } from "react";
import { Icono, InsigniaContador } from "@/shared/componentes";
import { colores, radios } from "@/styles";
import {
  ETAPAS_COCINA,
  agruparPorEtapa,
  type EtapaCocina,
  type PedidoCocina,
} from "../dominio/pedido-cocina";
import { textosCocina } from "./cocina.textos";
import { TarjetaPedidoCocina } from "./tarjeta-pedido-cocina";

const textos = textosCocina;

export interface PropsVistaKanban {
  pedidos: readonly PedidoCocina[];
  ocupado: boolean;
  alEmpezar: (pedido: PedidoCocina) => void;
  alMarcarListo: (pedido: PedidoCocina) => void;
  alVerEtiqueta: (pedido: PedidoCocina) => void;
}

export function VistaKanban({
  pedidos,
  ocupado,
  alEmpezar,
  alMarcarListo,
  alVerEtiqueta,
}: PropsVistaKanban) {
  const [plegadas, setPlegadas] = useState<ReadonlySet<EtapaCocina>>(new Set());
  const grupos = agruparPorEtapa(pedidos);

  function alternar(etapa: EtapaCocina) {
    setPlegadas((actuales) => {
      const siguientes = new Set(actuales);
      if (siguientes.has(etapa)) siguientes.delete(etapa);
      else siguientes.add(etapa);
      return siguientes;
    });
  }

  return (
    <Box
      sx={{
        display: "grid",
        gap: 2,
        alignItems: "start",
        gridTemplateColumns: { movil: "1fr", tablet: "repeat(3, minmax(0, 1fr))" },
      }}
    >
      {ETAPAS_COCINA.map((etapa) => {
        const nombre = textos.columnas[etapa];
        const lista = grupos[etapa];
        const plegada = plegadas.has(etapa);
        return (
          <Box
            key={etapa}
            component="section"
            aria-label={textos.columna.contador(nombre, lista.length)}
            sx={{
              backgroundColor: colores.suave,
              border: `1px solid ${colores.borde}`,
              borderRadius: `${radios.tarjeta}px`,
              p: 1.5,
              display: "grid",
              gap: 1.25,
              minWidth: 0,
            }}
          >
            <ButtonBase
              aria-expanded={!plegada}
              aria-label={
                plegada ? textos.columna.desplegar(nombre) : textos.columna.plegar(nombre)
              }
              onClick={() => alternar(etapa)}
              sx={{ display: "flex", justifyContent: "space-between", gap: 1, minHeight: 44 }}
            >
              <Typography variant="h3" component="h2">
                {nombre}
              </Typography>
              <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                <InsigniaContador cantidad={lista.length} descripcion={nombre} />
                <Icono icono={plegada ? ChevronDown : ChevronUp} />
              </Box>
            </ButtonBase>
            {plegada ? null : lista.length === 0 ? (
              <Typography variant="cuerpo" component="p" sx={{ py: 1 }}>
                {textos.columna.sinPedidos}
              </Typography>
            ) : (
              lista.map((pedido) => (
                <TarjetaPedidoCocina
                  key={pedido.id}
                  pedido={pedido}
                  ocupado={ocupado}
                  alEmpezar={() => alEmpezar(pedido)}
                  alMarcarListo={() => alMarcarListo(pedido)}
                  alVerEtiqueta={() => alVerEtiqueta(pedido)}
                />
              ))
            )}
          </Box>
        );
      })}
    </Box>
  );
}
