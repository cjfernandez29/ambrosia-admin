"use client";

import Box from "@mui/material/Box";
import Skeleton from "@mui/material/Skeleton";
import Typography from "@mui/material/Typography";
import { CircleCheck, Scale, UtensilsCrossed } from "lucide-react";
import { useState } from "react";
import {
  ContenedorPantalla,
  EncabezadoConFecha,
  EstadoError,
  EstadoVacio,
  FiltrosChips,
  TablaPaginada,
  TarjetaIndicador,
  type ColumnaTabla,
} from "@/shared/componentes";
import {
  TAMANO_PAGINA_PRODUCCION,
  TIPOS_COMPONENTE,
  porcentajePreparado,
  unidadDeComponente,
  type ComponenteProduccion,
  type TipoComponente,
} from "../dominio/produccion";
import { useProduccion } from "./hooks/use-produccion";
import { textosProduccion } from "./produccion.textos";

const textos = textosProduccion;
const TODOS = "todos";
const OPCIONES_TIPO = [
  { valor: TODOS, etiqueta: textos.filtro.todos },
  ...TIPOS_COMPONENTE.map((tipo) => ({ valor: tipo, etiqueta: textos.filtro.tipos[tipo] })),
];

function esTipo(valor: string): valor is TipoComponente {
  return (TIPOS_COMPONENTE as readonly string[]).includes(valor);
}

const columnas: ColumnaTabla<ComponenteProduccion>[] = [
  {
    id: "comida",
    encabezado: textos.tabla.columnas.comida,
    esencial: true,
    celda: (fila) => (
      <Box sx={{ display: "grid" }}>
        <Typography variant="textoTabla" component="span" sx={{ fontWeight: 700 }}>
          {fila.nombre}
        </Typography>
        <Typography variant="etiqueta" component="span">
          {textos.tabla.tipos[fila.tipo]}
        </Typography>
      </Box>
    ),
  },
  {
    id: "porciones",
    encabezado: textos.tabla.columnas.porciones,
    alinear: "right",
    celda: (fila) => fila.porciones,
  },
  {
    id: "total",
    encabezado: textos.tabla.columnas.total,
    alinear: "right",
    esencial: true,
    celda: (fila) => (
      <Typography variant="textoTabla" component="span" sx={{ fontWeight: 800 }}>
        {textos.tabla.cantidad(fila.gramosTotales, unidadDeComponente(fila.tipo))}
      </Typography>
    ),
  },
];

export function PantallaProduccion() {
  const [tipo, setTipo] = useState<string>(TODOS);
  const [pagina, setPagina] = useState(1);
  const consulta = useProduccion({ tipo: esTipo(tipo) ? tipo : null, pagina });
  const datos = consulta.data;

  return (
    <ContenedorPantalla>
      <EncabezadoConFecha titulo={textos.titulo} descripcion={textos.descripcion} />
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
      {datos ? (
        <Box sx={{ display: "grid", gap: 2 }}>
          <Box
            sx={{
              display: "grid",
              gap: 1.5,
              gridTemplateColumns: {
                movil: "repeat(2, minmax(0, 1fr))",
                escritorio: "repeat(3, minmax(0, 1fr))",
              },
            }}
          >
            <TarjetaIndicador
              icono={UtensilsCrossed}
              etiqueta={textos.indicadores.aPreparar}
              valor={String(datos.porcionesAPreparar)}
            />
            <TarjetaIndicador
              icono={CircleCheck}
              tono="miel"
              etiqueta={textos.indicadores.preparadas}
              valor={String(datos.porcionesPreparadas)}
              detalle={textos.indicadores.detallePreparadas(porcentajePreparado(datos))}
            />
          </Box>
          {datos.porcionesAPreparar === 0 ? (
            <EstadoVacio icono={Scale} titulo={textos.vacio} />
          ) : (
            <>
              <FiltrosChips
                etiqueta={textos.filtro.etiqueta}
                opciones={OPCIONES_TIPO}
                valor={tipo}
                onCambiar={(valor) => {
                  setTipo(valor);
                  setPagina(1);
                }}
              />
              <TablaPaginada
                titulo={textos.tabla.titulo}
                columnas={columnas}
                filas={datos.componentes.items}
                claveFila={(fila) => `${fila.tipo}-${fila.nombre}`}
                textoVacio={textos.tabla.vacio}
                paginacion={{
                  total: datos.componentes.total,
                  porPagina: TAMANO_PAGINA_PRODUCCION,
                  pagina: datos.componentes.pagina,
                  unidad: textos.tabla.unidad,
                  onCambiar: setPagina,
                }}
              />
            </>
          )}
        </Box>
      ) : null}
    </ContenedorPantalla>
  );
}
