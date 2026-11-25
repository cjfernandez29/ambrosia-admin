"use client";

import Box from "@mui/material/Box";
import { useState } from "react";
import {
  BotonPrincipal,
  PastillaEstado,
  TablaPaginada,
  type ColumnaTabla,
} from "@/shared/componentes";
import { TAMANO_PAGINA_TABLA, accionSiguiente, type PedidoCocina } from "../dominio/pedido-cocina";
import { textosCocina } from "./cocina.textos";
import { textoGramos, textoMililitros } from "./detalle-pedido-cocina";

const textos = textosCocina;

export interface PropsVistaTabla {
  pedidos: readonly PedidoCocina[];
  ocupado: boolean;
  alEmpezar: (pedido: PedidoCocina) => void;
  alMarcarListo: (pedido: PedidoCocina) => void;
  alVerEtiqueta: (pedido: PedidoCocina) => void;
}

export function VistaTabla({
  pedidos,
  ocupado,
  alEmpezar,
  alMarcarListo,
  alVerEtiqueta,
}: PropsVistaTabla) {
  const [pagina, setPagina] = useState(1);
  const totalPaginas = Math.max(1, Math.ceil(pedidos.length / TAMANO_PAGINA_TABLA));
  const actual = Math.min(pagina, totalPaginas);
  const visibles = pedidos.slice((actual - 1) * TAMANO_PAGINA_TABLA, actual * TAMANO_PAGINA_TABLA);

  const columnas: ColumnaTabla<PedidoCocina>[] = [
    {
      id: "pedido",
      encabezado: textos.tabla.columnas.pedido,
      esencial: true,
      celda: (fila) => `${fila.codigo} · ${fila.franja}`,
    },
    { id: "cliente", encabezado: textos.tabla.columnas.cliente, celda: (fila) => fila.cliente },
    {
      id: "plato",
      encabezado: textos.tabla.columnas.plato,
      celda: (fila) => textoGramos(fila.plato),
    },
    {
      id: "carbohidratos",
      encabezado: textos.tabla.columnas.carbohidratos,
      celda: (fila) => textoGramos(fila.carbohidrato),
    },
    {
      id: "bebida",
      encabezado: textos.tabla.columnas.bebida,
      celda: (fila) => textoMililitros(fila.bebida),
    },
    {
      id: "ensalada",
      encabezado: textos.tabla.columnas.ensalada,
      celda: (fila) => textoGramos(fila.ensalada),
    },
    {
      id: "cubiertos",
      encabezado: textos.tabla.columnas.cubiertos,
      celda: (fila) => (fila.cubiertos ? textos.tarjeta.si : textos.tarjeta.no),
    },
    {
      id: "alergias",
      encabezado: textos.tabla.columnas.alergias,
      celda: (fila) =>
        fila.alergias.length > 0 ? fila.alergias.join(", ") : textos.tarjeta.ninguna,
    },
    {
      id: "notas",
      encabezado: textos.tabla.columnas.notas,
      celda: (fila) => fila.nota ?? textos.tarjeta.ninguna,
    },
    {
      id: "estado",
      encabezado: textos.tabla.columnas.estado,
      esencial: true,
      celda: (fila) => (
        <PastillaEstado tono={fila.etapa}>{textos.columnas[fila.etapa]}</PastillaEstado>
      ),
    },
    {
      id: "acciones",
      encabezado: textos.tabla.columnas.acciones,
      esencial: true,
      celda: (fila) => {
        const accion = accionSiguiente(fila.etapa);
        return (
          <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
            {accion === "empezar" ? (
              <BotonPrincipal
                tono="naranja"
                deshabilitado={ocupado}
                onClick={() => alEmpezar(fila)}
              >
                {textos.acciones.empezarPedido(fila.codigo)}
              </BotonPrincipal>
            ) : null}
            {accion === "listo" ? (
              <BotonPrincipal
                tono="hoja"
                deshabilitado={ocupado}
                onClick={() => alMarcarListo(fila)}
              >
                {textos.acciones.listoPedido(fila.codigo)}
              </BotonPrincipal>
            ) : null}
            {fila.etapa === "listo_para_entregar" ? (
              <BotonPrincipal tono="bosque" onClick={() => alVerEtiqueta(fila)}>
                {textos.acciones.etiquetaPedido(fila.codigo)}
              </BotonPrincipal>
            ) : null}
          </Box>
        );
      },
    },
  ];

  return (
    <TablaPaginada
      titulo={textos.tabla.titulo}
      columnas={columnas}
      filas={visibles}
      claveFila={(fila) => fila.id}
      textoVacio={textos.tabla.vacio}
      paginacion={{
        total: pedidos.length,
        porPagina: TAMANO_PAGINA_TABLA,
        pagina: actual,
        unidad: textos.tabla.unidad,
        onCambiar: setPagina,
      }}
    />
  );
}
