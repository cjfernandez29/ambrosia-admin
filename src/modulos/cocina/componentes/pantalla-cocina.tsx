"use client";

import Box from "@mui/material/Box";
import { ChefHat } from "lucide-react";
import dynamic from "next/dynamic";
import { useState } from "react";
import {
  ContenedorPantalla,
  EncabezadoConFecha,
  EstadoError,
  EstadoVacio,
  FiltrosChips,
  GrupoChips,
  type OpcionFiltro,
} from "@/shared/componentes";
import { useMontadaAlAbrir } from "@/shared/hooks";
import { FRANJA_INMEDIATA, filtrarPorFranja, franjasDe } from "../dominio/pedido-cocina";
import { textosCocina } from "./cocina.textos";
import { useAccionesCocina } from "./hooks/use-acciones-cocina";
import { usePedidosCocina } from "./hooks/use-pedidos-cocina";
import { VistaKanban } from "./vista-kanban";
import { EsqueletoCocina } from "./esqueleto-cocina";

const VistaTabla = dynamic(() => import("./vista-tabla").then((modulo) => modulo.VistaTabla));
const VentanaEtiqueta = dynamic(() =>
  import("./ventana-etiqueta").then((modulo) => modulo.VentanaEtiqueta),
);

const textos = textosCocina;
const TODAS = "todas";

type Vista = "kanban" | "tabla";

export function PantallaCocina() {
  const consulta = usePedidosCocina();
  const { empezar, marcarListo, mover } = useAccionesCocina();
  const [vista, setVista] = useState<Vista>("kanban");
  const [franja, setFranja] = useState<string>(TODAS);
  const [etiquetaDe, setEtiquetaDe] = useState<string | null>(null);
  const etiquetaMontada = useMontadaAlAbrir(etiquetaDe !== null);

  const pedidos = consulta.data ?? [];
  const franjas = franjasDe(pedidos);
  const franjaActiva = franja === TODAS || franjas.includes(franja) ? franja : TODAS;
  const visibles = filtrarPorFranja(pedidos, franjaActiva === TODAS ? null : franjaActiva);
  const ocupado = empezar.isPending || marcarListo.isPending || mover.isPending;

  const opciones: OpcionFiltro<string>[] = [
    { valor: TODAS, etiqueta: textos.franja.todas, cantidad: pedidos.length },
    ...franjas.map((nombre) => ({
      valor: nombre,
      etiqueta: nombre === FRANJA_INMEDIATA ? FRANJA_INMEDIATA : nombre,
      cantidad: pedidos.filter((pedido) => pedido.franja === nombre).length,
    })),
  ];

  return (
    <ContenedorPantalla>
      <EncabezadoConFecha titulo={textos.titulo} descripcion={textos.descripcion} />
      <Box
        sx={{
          display: "flex",
          gap: 1.5,
          mb: 2,
          flexDirection: { movil: "column", escritorioAmplio: "row" },
          alignItems: { movil: "stretch", escritorioAmplio: "center" },
          justifyContent: "space-between",
        }}
      >
        <GrupoChips
          etiqueta={textos.vista.etiqueta}
          opciones={[
            { valor: "kanban", etiqueta: textos.vista.kanban },
            { valor: "tabla", etiqueta: textos.vista.tabla },
          ]}
          valor={vista}
          onCambiar={setVista}
        />
        <FiltrosChips
          etiqueta={textos.franja.etiqueta}
          opciones={opciones}
          valor={franjaActiva}
          onCambiar={setFranja}
        />
      </Box>
      {consulta.isPending ? <EsqueletoCocina etiqueta={textos.cargando} /> : null}
      {consulta.isError ? (
        <EstadoError
          titulo={textos.errorCarga.titulo}
          texto={textos.errorCarga.texto}
          alReintentar={() => void consulta.refetch()}
        />
      ) : null}
      {consulta.data && pedidos.length === 0 ? (
        <EstadoVacio icono={ChefHat} titulo={textos.vacioGeneral} />
      ) : null}
      {consulta.data && pedidos.length > 0 && vista === "kanban" ? (
        <VistaKanban
          pedidos={visibles}
          ocupado={ocupado}
          alEmpezar={(pedido) => empezar.mutate(pedido.id)}
          alMarcarListo={(pedido) => marcarListo.mutate(pedido.id)}
          alMover={(pedido, acciones) => mover.mutate({ id: pedido.id, acciones })}
          alVerEtiqueta={(pedido) => setEtiquetaDe(pedido.id)}
        />
      ) : null}
      {consulta.data && pedidos.length > 0 && vista === "tabla" ? (
        <VistaTabla
          pedidos={visibles}
          ocupado={ocupado}
          alEmpezar={(pedido) => empezar.mutate(pedido.id)}
          alMarcarListo={(pedido) => marcarListo.mutate(pedido.id)}
          alVerEtiqueta={(pedido) => setEtiquetaDe(pedido.id)}
        />
      ) : null}
      {etiquetaMontada ? (
        <VentanaEtiqueta pedidoId={etiquetaDe} alCerrar={() => setEtiquetaDe(null)} />
      ) : null}
    </ContenedorPantalla>
  );
}
