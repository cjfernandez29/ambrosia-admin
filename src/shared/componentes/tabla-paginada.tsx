"use client";

import Box from "@mui/material/Box";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";
import type { KeyboardEvent, ReactNode } from "react";
import { useDispositivo } from "../hooks/use-dispositivo";
import { colores, radios, sombras } from "@/styles";
import { Paginacion, type PropsPaginacion } from "./paginacion";

export interface ColumnaTabla<F> {
  id: string;
  encabezado: string;
  celda: (fila: F) => ReactNode;
  esencial?: boolean;
  alinear?: "left" | "right" | "center";
}

export interface PropsTablaPaginada<F> {
  titulo: string;
  columnas: readonly ColumnaTabla<F>[];
  filas: readonly F[];
  claveFila: (fila: F) => string;
  textoVacio: string;
  paginacion?: PropsPaginacion;
  alPulsarFila?: (fila: F) => void;
  etiquetaFila?: (fila: F) => string;
}

export function TablaPaginada<F>({
  titulo,
  columnas,
  filas,
  claveFila,
  textoVacio,
  paginacion,
  alPulsarFila,
  etiquetaFila,
}: PropsTablaPaginada<F>) {
  const esMovil = useDispositivo() === "movil";
  const visibles = esMovil ? columnas.filter((columna) => columna.esencial) : columnas;

  return (
    <Box
      sx={{
        backgroundColor: colores.superficie,
        border: `1px solid ${colores.borde}`,
        borderRadius: `${radios.tarjeta}px`,
        boxShadow: sombras.tarjeta,
        overflow: "hidden",
      }}
    >
      <Box sx={{ overflowX: "auto" }}>
        <Table aria-label={titulo} size="small">
          <TableHead>
            <TableRow>
              {visibles.map((columna) => (
                <TableCell key={columna.id} scope="col" align={columna.alinear ?? "left"}>
                  {columna.encabezado}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {filas.length === 0 ? (
              <TableRow>
                <TableCell colSpan={visibles.length}>
                  <Typography
                    variant="cuerpo"
                    component="p"
                    sx={{ color: colores.textoSuave, textAlign: "center", py: 3 }}
                  >
                    {textoVacio}
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              filas.map((fila) => (
                <TableRow
                  key={claveFila(fila)}
                  hover
                  {...(alPulsarFila
                    ? {
                        tabIndex: 0,
                        "aria-label": etiquetaFila?.(fila),
                        onClick: () => alPulsarFila(fila),
                        onKeyDown: (evento: KeyboardEvent<HTMLTableRowElement>) => {
                          if (evento.target !== evento.currentTarget) return;
                          if (evento.key === "Enter" || evento.key === " ") {
                            evento.preventDefault();
                            alPulsarFila(fila);
                          }
                        },
                        sx: {
                          cursor: "pointer",
                          "&:focus-visible": {
                            outline: `3px solid ${colores.verdeHoja}`,
                            outlineOffset: -3,
                          },
                        },
                      }
                    : {})}
                >
                  {visibles.map((columna) => (
                    <TableCell key={columna.id} align={columna.alinear ?? "left"}>
                      {columna.celda(fila)}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Box>
      {paginacion && filas.length > 0 ? (
        <Box sx={{ px: 2, py: 1.5, borderTop: `1px solid ${colores.borde}` }}>
          <Paginacion {...paginacion} />
        </Box>
      ) : null}
    </Box>
  );
}
