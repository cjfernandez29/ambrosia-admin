"use client";

import Box from "@mui/material/Box";
import Link from "@mui/material/Link";
import Typography from "@mui/material/Typography";
import { CircleCheck, ClipboardCheck, Truck } from "lucide-react";
import { useState } from "react";
import { VentanaDetallePedido } from "@/modulos/pedidos";
import {
  ContenedorPantalla,
  EncabezadoConFecha,
  EstadoError,
  EstadoVacio,
  FiltrosChips,
  PastillaEstado,
  TablaPaginada,
  TarjetaIndicador,
  type ColumnaTabla,
  type OpcionFiltro,
} from "@/shared/componentes";
import { formatearHoraLima } from "@/shared/utils/dates";
import { colores } from "@/styles";
import {
  TAMANO_PAGINA_ASIGNADOS,
  TODOS_LOS_REPARTIDORES,
  type PedidoAsignado,
} from "../dominio/pedido-asignado";
import { useFiltroPedidosAsignados } from "./hooks/use-filtro-pedidos-asignados";
import { usePedidosAsignados } from "./hooks/use-pedidos-asignados";
import { textosSeguimientoEntregas } from "./seguimiento-entregas.textos";
import { EsqueletoPedidosAsignados } from "./esqueleto-pedidos-asignados";

const textos = textosSeguimientoEntregas;
const titulos = textos.tabla.columnas;

function hora(iso: string | null): string {
  return iso ? formatearHoraLima(new Date(iso)) : textos.tabla.sinHora;
}

function crearColumnas(
  alVerPedido: (fila: PedidoAsignado) => void,
): ColumnaTabla<PedidoAsignado>[] {
  return [
    {
      id: "codigo",
      encabezado: titulos.codigo,
      esencial: true,
      celda: (fila) => (
        <Link
          component="button"
          type="button"
          onClick={() => alVerPedido(fila)}
          aria-label={textos.tabla.verPedido(fila.codigo)}
          sx={{ fontWeight: 800, verticalAlign: "baseline" }}
        >
          {fila.codigo}
        </Link>
      ),
    },
    {
      id: "cliente",
      encabezado: titulos.cliente,
      celda: (fila) => (
        <Box sx={{ display: "grid", gap: 0.25 }}>
          <Typography variant="textoTabla" component="span">
            {fila.cliente}
          </Typography>
          <Typography variant="textoTabla" component="span" sx={{ color: colores.textoSuave }}>
            {fila.plato}
          </Typography>
        </Box>
      ),
    },
    {
      id: "direccion",
      encabezado: titulos.direccion,
      celda: (fila) => fila.direccion ?? textos.tabla.sinDireccion,
    },
    { id: "franja", encabezado: titulos.franja, celda: (fila) => fila.franja },
    {
      id: "repartidor",
      encabezado: titulos.repartidor,
      esencial: true,
      celda: (fila) => fila.repartidor.nombre,
    },
    {
      id: "estado",
      encabezado: titulos.estado,
      esencial: true,
      celda: (fila) => (
        <PastillaEstado tono={fila.estado}>{textos.estados[fila.estado]}</PastillaEstado>
      ),
    },
    { id: "asignado", encabezado: titulos.asignado, celda: (fila) => hora(fila.asignadoEn) },
    { id: "entregado", encabezado: titulos.entregado, celda: (fila) => hora(fila.entregadoEn) },
  ];
}

export function PantallaPedidosAsignados() {
  const { filtro, cambiar } = useFiltroPedidosAsignados();
  const [paginaElegida, setPaginaElegida] = useState({
    repartidorId: filtro.repartidorId,
    pagina: 1,
  });
  const pagina = paginaElegida.repartidorId === filtro.repartidorId ? paginaElegida.pagina : 1;
  const consulta = usePedidosAsignados(filtro, pagina);
  const datos = consulta.data;
  const [pedidoAbierto, setPedidoAbierto] = useState<PedidoAsignado | null>(null);
  const columnas = crearColumnas(setPedidoAbierto);
  const repartidores = datos?.repartidores ?? [];
  const totalDelDia = repartidores.reduce(
    (suma, repartidor) => suma + repartidor.enCamino + repartidor.entregados,
    0,
  );

  const opciones: OpcionFiltro<string>[] = [
    { valor: TODOS_LOS_REPARTIDORES, etiqueta: textos.filtros.todos, cantidad: totalDelDia },
    ...repartidores.map((repartidor) => ({
      valor: repartidor.id,
      etiqueta: repartidor.nombre,
      cantidad: repartidor.enCamino + repartidor.entregados,
    })),
  ];

  return (
    <ContenedorPantalla>
      <EncabezadoConFecha titulo={textos.titulo} descripcion={textos.descripcion} />
      {consulta.isPending ? <EsqueletoPedidosAsignados etiqueta={textos.cargando} /> : null}
      {consulta.isError ? (
        <EstadoError
          titulo={textos.errorCarga.titulo}
          texto={textos.errorCarga.texto}
          alReintentar={() => void consulta.refetch()}
        />
      ) : null}
      {datos ? (
        <Box sx={{ display: "grid", gap: 2 }}>
          <Box
            sx={{
              display: "grid",
              gap: 1.5,
              gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
              maxWidth: { escritorio: 640 },
            }}
          >
            <TarjetaIndicador
              icono={Truck}
              etiqueta={textos.indicadores.enCamino}
              valor={String(datos.enCamino)}
            />
            <TarjetaIndicador
              icono={CircleCheck}
              tono="miel"
              etiqueta={textos.indicadores.entregados}
              valor={String(datos.entregados)}
            />
          </Box>
          {totalDelDia === 0 ? (
            <EstadoVacio icono={ClipboardCheck} titulo={textos.vacioDelDia} />
          ) : (
            <>
              <FiltrosChips
                etiqueta={textos.filtros.etiqueta}
                opciones={opciones}
                valor={filtro.repartidorId ?? TODOS_LOS_REPARTIDORES}
                onCambiar={(valor) =>
                  cambiar({ repartidorId: valor === TODOS_LOS_REPARTIDORES ? null : valor })
                }
              />
              <TablaPaginada
                titulo={textos.tabla.titulo}
                columnas={columnas}
                filas={datos.pedidos.items}
                claveFila={(fila) => fila.id}
                textoVacio={textos.vacio}
                paginacion={{
                  total: datos.pedidos.total,
                  porPagina: TAMANO_PAGINA_ASIGNADOS,
                  pagina: datos.pedidos.pagina,
                  unidad: textos.tabla.unidad,
                  onCambiar: (siguiente) =>
                    setPaginaElegida({ repartidorId: filtro.repartidorId, pagina: siguiente }),
                }}
              />
            </>
          )}
        </Box>
      ) : null}
      <VentanaDetallePedido
        pedidoId={pedidoAbierto?.id ?? null}
        codigo={pedidoAbierto?.codigo}
        alCerrar={() => setPedidoAbierto(null)}
      />
    </ContenedorPantalla>
  );
}
