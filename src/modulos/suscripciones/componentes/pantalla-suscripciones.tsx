"use client";

import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import {
  AvisoBloqueo,
  ContenedorPantalla,
  EncabezadoConFecha,
  Tarjeta,
  TablaPaginada,
  type ColumnaTabla,
} from "@/shared/componentes";
import { textosSuscripciones } from "./suscripciones.textos";

const textos = textosSuscripciones;

type FilaEjemplo = (typeof textos.tabla.filas)[number];

const columnas: ColumnaTabla<FilaEjemplo>[] = [
  {
    id: "cliente",
    encabezado: textos.tabla.columnas.cliente,
    esencial: true,
    celda: (f) => f.cliente,
  },
  { id: "plan", encabezado: textos.tabla.columnas.plan, celda: (f) => f.plan },
  { id: "dias", encabezado: textos.tabla.columnas.dias, celda: (f) => f.dias },
  { id: "inicio", encabezado: textos.tabla.columnas.inicio, celda: (f) => f.inicio },
  { id: "fin", encabezado: textos.tabla.columnas.fin, celda: (f) => f.fin },
  {
    id: "estado",
    encabezado: textos.tabla.columnas.estado,
    esencial: true,
    celda: (f) => f.estado,
  },
];

export function PantallaSuscripciones() {
  return (
    <ContenedorPantalla>
      <EncabezadoConFecha titulo={textos.titulo} descripcion={textos.descripcion} />
      <Box sx={{ display: "grid", gap: 2.5 }}>
        <AvisoBloqueo titulo={textos.bloqueo.titulo} texto={textos.bloqueo.texto} />
        <Box
          inert
          aria-hidden
          data-vista-ejemplo
          sx={{ display: "grid", gap: 2, opacity: 0.5, pointerEvents: "none", userSelect: "none" }}
        >
          <Typography variant="etiqueta" component="p">
            {textos.vistaPrevia}
          </Typography>
          <Box
            sx={{
              display: "grid",
              gap: 2,
              gridTemplateColumns: { movil: "1fr", tablet: "repeat(3, minmax(0, 1fr))" },
            }}
          >
            {textos.planes.lista.map((plan) => (
              <Tarjeta key={plan.id} component="div">
                <Typography variant="h3" component="p">
                  {plan.nombre}
                </Typography>
                <Typography variant="cuerpo" component="p">
                  {plan.detalle}
                </Typography>
              </Tarjeta>
            ))}
          </Box>
          <TablaPaginada
            titulo={textos.tabla.titulo}
            columnas={columnas}
            filas={textos.tabla.filas}
            claveFila={(fila) => fila.id}
            textoVacio={textos.tabla.vacio}
          />
        </Box>
      </Box>
    </ContenedorPantalla>
  );
}
