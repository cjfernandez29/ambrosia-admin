"use client";

import Box from "@mui/material/Box";
import Link from "@mui/material/Link";
import Skeleton from "@mui/material/Skeleton";
import Typography from "@mui/material/Typography";
import { ClipboardList } from "lucide-react";
import { useEffect, useState } from "react";
import {
  Buscador,
  ContenedorPantalla,
  EncabezadoConFecha,
  EstadoError,
  EstadoVacio,
  FiltrosChips,
  TablaPaginada,
  type ColumnaTabla,
  type OpcionFiltro,
} from "@/shared/componentes";
import { useValorDiferido } from "@/shared/hooks";
import { formatearPrecio } from "@/shared/utils/currency";
import {
  ETAPAS_PEDIDO,
  TAMANO_PAGINA_PEDIDOS,
  calcularEtapaPedido,
  type FiltroEstado,
  type PedidoAdmin,
} from "../dominio/pedido";
import { EtiquetaPedido } from "./etiqueta-pedido";
import { useFiltrosPedidos } from "./hooks/use-filtros-pedidos";
import { useContadoresPorEtapa, usePedidos } from "./hooks/use-pedidos";
import { PanelDetallePedido } from "./panel-detalle-pedido";
import { PastillaEtapa } from "./pastilla-etapa";
import { textosPedidos } from "./pedidos.textos";
import { VentanaAvisoPedido, type AvisoPedido } from "./ventana-aviso-pedido";

const textos = textosPedidos;

function textoPago(pedido: PedidoAdmin): string {
  const metodo = textos.metodos[pedido.pago.metodo];
  if (pedido.pago.estado === "por_confirmar") return `${metodo} · ${textos.tabla.pendiente}`;
  if (pedido.pago.estado === "rechazado") return `${metodo} · ${textos.tabla.rechazado}`;
  return metodo;
}

export function PantallaPedidos() {
  const { filtro, cambiar } = useFiltrosPedidos();
  const [busqueda, setBusqueda] = useState(filtro.q);
  const diferida = useValorDiferido(busqueda.trim(), 250);
  const consulta = usePedidos(filtro);
  const contadores = useContadoresPorEtapa();
  const [pedidoAbierto, setPedidoAbierto] = useState<PedidoAdmin | null>(null);
  const [panelAbierto, setPanelAbierto] = useState(false);
  const [aviso, setAviso] = useState<AvisoPedido | null>(null);
  const [avisoAbierto, setAvisoAbierto] = useState(false);

  const abrirPedido = (pedido: PedidoAdmin) => {
    setPedidoAbierto(pedido);
    setPanelAbierto(true);
  };

  const abrirAviso = (nuevo: AvisoPedido) => {
    setAviso(nuevo);
    setAvisoAbierto(true);
  };

  useEffect(() => {
    if (diferida !== filtro.q) cambiar({ q: diferida, pagina: 1 });
  }, [diferida, filtro.q, cambiar]);

  const opciones: OpcionFiltro<FiltroEstado>[] = [
    { valor: "todos", etiqueta: textos.filtros.todos, cantidad: contadores.data?.total },
    ...ETAPAS_PEDIDO.map((etapa) => ({
      valor: etapa,
      etiqueta: textos.etapas[etapa],
      cantidad: contadores.data?.porEtapa.find((item) => item.etapa === etapa)?.cantidad,
    })),
  ];

  const columnas: ColumnaTabla<PedidoAdmin>[] = [
    {
      id: "codigo",
      encabezado: textos.tabla.columnas.codigo,
      esencial: true,
      celda: (fila) => (
        <Link
          component="button"
          type="button"
          underline="always"
          aria-label={textos.tabla.verPedido(fila.codigo)}
          onClick={(evento) => {
            evento.stopPropagation();
            abrirPedido(fila);
          }}
          onKeyDown={(evento) => evento.stopPropagation()}
          sx={{ fontWeight: 800, fontVariantNumeric: "tabular-nums" }}
        >
          {fila.codigo}
        </Link>
      ),
    },
    {
      id: "cliente",
      encabezado: textos.tabla.columnas.cliente,
      esencial: true,
      celda: (fila) => (
        <Box sx={{ display: "grid", gap: 0.5, justifyItems: "start" }}>
          <Typography variant="textoTabla" component="span">
            {fila.cliente.nombre}
          </Typography>
          {fila.alergias.length > 0 || fila.nota ? (
            <Box sx={{ display: "flex", gap: 0.75, flexWrap: "wrap" }}>
              {fila.alergias.length > 0 ? (
                <EtiquetaPedido
                  variante="alergias"
                  texto={textos.tabla.alergias}
                  etiqueta={textos.tabla.verAlergias(fila.cliente.nombre)}
                  alPulsar={() => abrirAviso({ tipo: "alergias", pedido: fila })}
                />
              ) : null}
              {fila.nota ? (
                <EtiquetaPedido
                  variante="nota"
                  texto={textos.tabla.nota}
                  etiqueta={textos.tabla.verNota(fila.cliente.nombre)}
                  alPulsar={() => abrirAviso({ tipo: "nota", pedido: fila })}
                />
              ) : null}
            </Box>
          ) : null}
        </Box>
      ),
    },
    { id: "plato", encabezado: textos.tabla.columnas.plato, celda: (fila) => fila.plato.nombre },
    {
      id: "entrega",
      encabezado: textos.tabla.columnas.entrega,
      celda: (fila) =>
        fila.tipoEntrega === "delivery" ? textos.tabla.delivery : textos.tabla.recojo,
    },
    { id: "franja", encabezado: textos.tabla.columnas.franja, celda: (fila) => fila.franja },
    { id: "pago", encabezado: textos.tabla.columnas.pago, celda: textoPago },
    {
      id: "estado",
      encabezado: textos.tabla.columnas.estado,
      esencial: true,
      celda: (fila) => <PastillaEtapa etapa={calcularEtapaPedido(fila)} />,
    },
    {
      id: "total",
      encabezado: textos.tabla.columnas.total,
      alinear: "right",
      celda: (fila) => formatearPrecio(fila.totalCentimos),
    },
  ];

  const datos = consulta.data;
  const sinFiltros = filtro.estado === "todos" && !filtro.q;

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
        <FiltrosChips
          etiqueta={textos.filtros.etiqueta}
          opciones={opciones}
          valor={filtro.estado}
          onCambiar={(estado) => cambiar({ estado, pagina: 1 })}
        />
        <Buscador
          etiqueta={textos.buscador.etiqueta}
          marcador={textos.buscador.marcador}
          valor={busqueda}
          onCambiar={setBusqueda}
        />
      </Box>
      {consulta.isPending ? (
        <Skeleton variant="rounded" height={420} role="status" aria-label={textos.cargando} />
      ) : null}
      {consulta.isError ? (
        <EstadoError
          titulo={textos.errorCarga.titulo}
          texto={textos.errorCarga.texto}
          alReintentar={() => void consulta.refetch()}
        />
      ) : null}
      {datos && datos.total === 0 && sinFiltros ? (
        <EstadoVacio icono={ClipboardList} titulo={textos.vacioDelDia} />
      ) : null}
      {datos && (datos.total > 0 || !sinFiltros) ? (
        <TablaPaginada
          titulo={textos.tabla.titulo}
          columnas={columnas}
          filas={datos.items}
          claveFila={(fila) => fila.id}
          textoVacio={textos.vacio}
          paginacion={{
            total: datos.total,
            porPagina: TAMANO_PAGINA_PEDIDOS,
            pagina: datos.pagina,
            unidad: textos.tabla.unidad,
            onCambiar: (pagina) => cambiar({ pagina }),
          }}
          alPulsarFila={abrirPedido}
          etiquetaFila={(fila) => textos.tabla.verPedido(fila.codigo)}
        />
      ) : null}
      <PanelDetallePedido
        pedido={pedidoAbierto}
        abierto={panelAbierto}
        alCerrar={() => setPanelAbierto(false)}
      />
      <VentanaAvisoPedido
        aviso={aviso}
        abierta={avisoAbierto}
        alCerrar={() => setAvisoAbierto(false)}
      />
    </ContenedorPantalla>
  );
}
