"use client";

import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import { ChevronDown, ChevronUp } from "lucide-react";
import { useState, type DragEvent } from "react";
import { Icono, InsigniaContador } from "@/shared/componentes";
import { colores, radios } from "@/styles";
import {
  ETAPAS_COCINA,
  accionesParaMover,
  agruparPorEtapa,
  puedeMoverse,
  type AccionCocina,
  type EtapaCocina,
  type PedidoCocina,
} from "../dominio/pedido-cocina";
import { textosCocina } from "./cocina.textos";
import { TarjetaPedidoCocina } from "./tarjeta-pedido-cocina";

const textos = textosCocina;
const TIPO_ARRASTRE = "text/plain";

export interface PropsVistaKanban {
  pedidos: readonly PedidoCocina[];
  ocupado: boolean;
  alEmpezar: (pedido: PedidoCocina) => void;
  alMarcarListo: (pedido: PedidoCocina) => void;
  alMover: (pedido: PedidoCocina, acciones: AccionCocina[]) => void;
  alVerEtiqueta: (pedido: PedidoCocina) => void;
}

export function VistaKanban({
  pedidos,
  ocupado,
  alEmpezar,
  alMarcarListo,
  alMover,
  alVerEtiqueta,
}: PropsVistaKanban) {
  const [plegadas, setPlegadas] = useState<ReadonlySet<EtapaCocina>>(new Set());
  const [arrastrado, setArrastrado] = useState<PedidoCocina | null>(null);
  const [sobre, setSobre] = useState<EtapaCocina | null>(null);
  const grupos = agruparPorEtapa(pedidos);

  function alternar(etapa: EtapaCocina) {
    setPlegadas((actuales) => {
      const siguientes = new Set(actuales);
      if (siguientes.has(etapa)) siguientes.delete(etapa);
      else siguientes.add(etapa);
      return siguientes;
    });
  }

  function esDestinoValido(etapa: EtapaCocina) {
    return arrastrado !== null && accionesParaMover(arrastrado.etapa, etapa).length > 0;
  }

  function terminarArrastre() {
    setArrastrado(null);
    setSobre(null);
  }

  function alEmpezarArrastre(evento: DragEvent<HTMLElement>, pedido: PedidoCocina) {
    evento.dataTransfer.effectAllowed = "move";
    evento.dataTransfer.setData(TIPO_ARRASTRE, pedido.id);
    setArrastrado(pedido);
  }

  function alPasarSobre(evento: DragEvent<HTMLElement>, etapa: EtapaCocina) {
    if (!esDestinoValido(etapa)) return;
    evento.preventDefault();
    evento.dataTransfer.dropEffect = "move";
    if (sobre !== etapa) setSobre(etapa);
  }

  function alSoltar(evento: DragEvent<HTMLElement>, etapa: EtapaCocina) {
    evento.preventDefault();
    if (arrastrado) {
      const acciones = accionesParaMover(arrastrado.etapa, etapa);
      if (acciones.length > 0) alMover(arrastrado, acciones);
    }
    terminarArrastre();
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
        const valida = esDestinoValido(etapa);
        const resaltada = valida && sobre === etapa;
        return (
          <Box
            key={etapa}
            component="section"
            aria-label={textos.columna.contador(nombre, lista.length)}
            onDragOver={(evento: DragEvent<HTMLElement>) => alPasarSobre(evento, etapa)}
            onDragLeave={(evento: DragEvent<HTMLElement>) => {
              if (!evento.currentTarget.contains(evento.relatedTarget as Node | null)) {
                setSobre((actual) => (actual === etapa ? null : actual));
              }
            }}
            onDrop={(evento: DragEvent<HTMLElement>) => alSoltar(evento, etapa)}
            sx={{
              backgroundColor: resaltada ? colores.activoSuave : colores.suave,
              border: `1px ${valida ? "dashed" : "solid"} ${
                valida ? colores.verdeHoja : colores.borde
              }`,
              outline: resaltada ? `2px solid ${colores.verdeHoja}` : "none",
              borderRadius: `${radios.tarjeta}px`,
              p: 1.5,
              display: "grid",
              gap: 1.25,
              minWidth: 0,
              minHeight: arrastrado ? 160 : undefined,
              transition: "background-color 120ms, border-color 120ms",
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
              lista.map((pedido) => {
                const arrastrable = !ocupado && puedeMoverse(pedido.etapa);
                return (
                  <Box
                    key={pedido.id}
                    draggable={arrastrable}
                    onDragStart={(evento: DragEvent<HTMLElement>) =>
                      alEmpezarArrastre(evento, pedido)
                    }
                    onDragEnd={terminarArrastre}
                    sx={{
                      cursor: arrastrable ? "grab" : undefined,
                      opacity: arrastrado?.id === pedido.id ? 0.5 : 1,
                      "&:active": arrastrable ? { cursor: "grabbing" } : undefined,
                    }}
                  >
                    <TarjetaPedidoCocina
                      pedido={pedido}
                      ocupado={ocupado}
                      alEmpezar={() => alEmpezar(pedido)}
                      alMarcarListo={() => alMarcarListo(pedido)}
                      alVerEtiqueta={() => alVerEtiqueta(pedido)}
                    />
                  </Box>
                );
              })
            )}
          </Box>
        );
      })}
    </Box>
  );
}
