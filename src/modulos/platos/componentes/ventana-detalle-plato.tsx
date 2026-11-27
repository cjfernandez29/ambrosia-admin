"use client";

import Box from "@mui/material/Box";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import {
  BotonSecundario,
  EsqueletoTarjeta,
  EstadoError,
  Pastilla,
  Ventana,
} from "@/shared/componentes";
import { formatearPrecio } from "@/shared/utils/currency";
import { etiquetaCantidad, sumaMacros } from "../dominio/plato";
import { usePlato } from "./hooks/use-platos";
import { textosPlatos } from "./platos.textos";

const textos = textosPlatos.detalle;
const columnas = textosPlatos.formulario;

export interface PropsVentanaDetallePlato {
  platoId: string | null;
  alCerrar: () => void;
}

export function VentanaDetallePlato({ platoId, alCerrar }: PropsVentanaDetallePlato) {
  const consulta = usePlato(platoId);
  const plato = consulta.data;

  return (
    <Ventana
      abierta={platoId !== null}
      alCerrar={alCerrar}
      titulo={plato ? textos.titulo(plato.nombre) : textosPlatos.titulo}
      forma="completa-en-movil"
      ancho={560}
      acciones={<BotonSecundario onClick={alCerrar}>{textos.cerrar}</BotonSecundario>}
    >
      {consulta.isPending && platoId ? <EsqueletoTarjeta etiqueta={textos.cargando} conTitulo={false} lineas={6} /> : null}
      {consulta.isError ? (
        <EstadoError texto={textos.error} alReintentar={() => void consulta.refetch()} />
      ) : null}
      {plato ? (
        <Box sx={{ display: "grid", gap: 2 }}>
          <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
            <Pastilla variante="precio">
              {textos.precioPor(formatearPrecio(plato.precioCentimos), etiquetaCantidad(plato))}
            </Pastilla>
            <Pastilla variante="kcal">{`${plato.totales.kcal} kcal`}</Pastilla>
            <Pastilla variante="info">{`${textos.cantidad}: ${etiquetaCantidad(plato)}`}</Pastilla>
          </Box>
          <Box sx={{ overflowX: "auto" }}>
            <Table size="small" aria-label={columnas.componentes}>
              <TableHead>
                <TableRow>
                  <TableCell scope="col">{columnas.componentes}</TableCell>
                  <TableCell scope="col" align="right">
                    {columnas.kcal}
                  </TableCell>
                  <TableCell scope="col" align="right">
                    {columnas.gramos}
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                <TableRow>
                  <TableCell>{columnas.proteina}</TableCell>
                  <TableCell align="right">{plato.totales.proteinaKcal}</TableCell>
                  <TableCell align="right">{plato.totales.proteinaG}</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell>{columnas.carbohidratos}</TableCell>
                  <TableCell align="right">{plato.totales.carbohidratosKcal}</TableCell>
                  <TableCell align="right">{plato.totales.carbohidratosG}</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell>{columnas.grasa}</TableCell>
                  <TableCell align="right">{plato.totales.grasaKcal}</TableCell>
                  <TableCell align="right">{plato.totales.grasaG}</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell sx={{ fontWeight: 800 }}>{columnas.total}</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 800 }}>
                    {plato.totales.kcal}
                  </TableCell>
                  <TableCell align="right" sx={{ fontWeight: 800 }}>
                    {sumaMacros(plato.totales)}
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </Box>
        </Box>
      ) : null}
    </Ventana>
  );
}
