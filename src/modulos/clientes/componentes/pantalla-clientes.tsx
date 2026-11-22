"use client";

import Box from "@mui/material/Box";
import Link from "@mui/material/Link";
import Skeleton from "@mui/material/Skeleton";
import { Users } from "lucide-react";
import NextLink from "next/link";
import { useState } from "react";
import {
  Buscador,
  ContenedorPantalla,
  EncabezadoConFecha,
  EstadoError,
  EstadoVacio,
  TablaPaginada,
  type ColumnaTabla,
} from "@/shared/componentes";
import { RUTAS } from "@/shared/config/routes";
import { useValorDiferido } from "@/shared/hooks";
import { formatearFechaCorta } from "@/shared/utils/dates";
import { TAMANO_PAGINA_CLIENTES, type ClienteResumen } from "../dominio/cliente";
import { textosClientes } from "./clientes.textos";
import { useClientes } from "./hooks/use-clientes";

const textos = textosClientes;

function fecha(iso: string): string {
  return formatearFechaCorta(new Date(iso));
}

export function PantallaClientes() {
  const [busqueda, setBusqueda] = useState("");
  const [pagina, setPagina] = useState(1);
  const q = useValorDiferido(busqueda.trim(), 250);
  const consulta = useClientes({ q: q || undefined, pagina });

  const columnas: ColumnaTabla<ClienteResumen>[] = [
    {
      id: "registro",
      encabezado: textos.tabla.columnas.registro,
      celda: (fila) => fecha(fila.registradoEn),
    },
    {
      id: "cliente",
      encabezado: textos.tabla.columnas.cliente,
      celda: (fila) => fila.nombre,
      esencial: true,
    },
    {
      id: "edad",
      encabezado: textos.tabla.columnas.edad,
      celda: (fila) => textos.tabla.edad(fila.edad),
    },
    { id: "imc", encabezado: textos.tabla.columnas.imc, celda: (fila) => fila.imc.toFixed(1) },
    {
      id: "objetivo",
      encabezado: textos.tabla.columnas.objetivo,
      celda: (fila) => textos.objetivos[fila.objetivo],
    },
    {
      id: "ultimoPedido",
      encabezado: textos.tabla.columnas.ultimoPedido,
      celda: (fila) => (fila.ultimoPedidoEn ? fecha(fila.ultimoPedidoEn) : textos.tabla.sinPedidos),
    },
    {
      id: "controlHoy",
      encabezado: textos.tabla.columnas.controlHoy,
      celda: (fila) =>
        fila.controlHoy.hecho
          ? textos.tabla.controlHecho(fila.controlHoy.almuerzoKcal)
          : textos.tabla.controlPendiente,
    },
    {
      id: "ver",
      encabezado: textos.tabla.columnas.ver,
      esencial: true,
      alinear: "center",
      celda: (fila) => (
        <Link
          component={NextLink}
          href={RUTAS.cliente(fila.id)}
          aria-label={textos.tabla.verCliente(fila.nombre)}
          sx={{ fontWeight: 800, display: "inline-flex", minHeight: 44, alignItems: "center" }}
        >
          {textos.tabla.ver}
        </Link>
      ),
    },
  ];

  const datos = consulta.data;

  return (
    <ContenedorPantalla>
      <EncabezadoConFecha titulo={textos.titulo} descripcion={textos.descripcion} />
      <Box sx={{ mb: 2, display: "flex", justifyContent: { escritorio: "flex-end" } }}>
        <Buscador
          etiqueta={textos.buscador.etiqueta}
          marcador={textos.buscador.marcador}
          valor={busqueda}
          onCambiar={(valor) => {
            setBusqueda(valor);
            setPagina(1);
          }}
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
      {datos && datos.total === 0 && !q ? (
        <EstadoVacio icono={Users} titulo={textos.vacio.titulo} />
      ) : null}
      {datos && (datos.total > 0 || q) ? (
        <TablaPaginada
          titulo={textos.tabla.titulo}
          columnas={columnas}
          filas={datos.items}
          claveFila={(fila) => fila.id}
          textoVacio={textos.vacio.sinResultados}
          paginacion={{
            total: datos.total,
            porPagina: TAMANO_PAGINA_CLIENTES,
            pagina: datos.pagina,
            unidad: textos.tabla.unidad,
            onCambiar: setPagina,
          }}
        />
      ) : null}
    </ContenedorPantalla>
  );
}
