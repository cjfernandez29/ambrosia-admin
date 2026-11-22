"use client";

import Box from "@mui/material/Box";
import MenuItem from "@mui/material/MenuItem";
import Skeleton from "@mui/material/Skeleton";
import Typography from "@mui/material/Typography";
import { CircleCheck, Scale, UtensilsCrossed } from "lucide-react";
import { useState } from "react";
import {
  CampoTexto,
  ContenedorPantalla,
  EncabezadoConFecha,
  EstadoError,
  EstadoVacio,
  TablaPaginada,
  TarjetaIndicador,
  type ColumnaTabla,
} from "@/shared/componentes";
import {
  TAMANO_PAGINA_PRODUCCION,
  porcentajePreparado,
  type ComponenteProduccion,
} from "../dominio/produccion";
import { useProduccion } from "./hooks/use-produccion";
import { textosProduccion } from "./produccion.textos";

const textos = textosProduccion;
const TODOS = "todos";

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
      <Box sx={{ display: "grid", justifyItems: "end" }}>
        <Typography variant="textoTabla" component="span" sx={{ fontWeight: 800 }}>
          {textos.tabla.gramos(fila.gramosTotales)}
        </Typography>
        <Typography variant="etiqueta" component="span">
          {textos.tabla.pendientes(fila.gramosPendientes)}
        </Typography>
      </Box>
    ),
  },
];

export function PantallaProduccion() {
  const [plato, setPlato] = useState<string>(TODOS);
  const [pagina, setPagina] = useState(1);
  const consulta = useProduccion({ plato: plato === TODOS ? null : plato, pagina });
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
          {datos.platosDelDia.length === 0 && plato === TODOS ? (
            <EstadoVacio icono={Scale} titulo={textos.vacio} />
          ) : (
            <>
              <Box sx={{ display: "flex", justifyContent: { escritorio: "flex-end" } }}>
                <CampoTexto
                  select
                  label={textos.filtro.etiqueta}
                  value={plato}
                  onChange={(evento) => {
                    setPlato(evento.target.value);
                    setPagina(1);
                  }}
                  sx={{ minWidth: { tablet: 280 }, width: { movil: "100%", tablet: "auto" } }}
                >
                  <MenuItem value={TODOS}>{textos.filtro.todos}</MenuItem>
                  {datos.platosDelDia.map((nombre) => (
                    <MenuItem key={nombre} value={nombre}>
                      {nombre}
                    </MenuItem>
                  ))}
                </CampoTexto>
              </Box>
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
