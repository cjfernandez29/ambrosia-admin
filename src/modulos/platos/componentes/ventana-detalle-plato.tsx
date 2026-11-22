"use client";

import Box from "@mui/material/Box";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";
import { BotonSecundario, Cargando, EstadoError, Pastilla, Ventana } from "@/shared/componentes";
import { formatearPrecio } from "@/shared/utils/currency";
import { etiquetaCantidad } from "../dominio/plato";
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
      ancho={720}
      acciones={<BotonSecundario onClick={alCerrar}>{textos.cerrar}</BotonSecundario>}
    >
      {consulta.isPending && platoId ? <Cargando etiqueta={textos.cargando} /> : null}
      {consulta.isError ? (
        <EstadoError texto={textos.error} alReintentar={() => void consulta.refetch()} />
      ) : null}
      {plato ? (
        <Box sx={{ display: "grid", gap: 2 }}>
          <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
            <Pastilla variante="precio">{formatearPrecio(plato.precioCentimos)}</Pastilla>
            <Pastilla variante="kcal">{`${plato.totales.kcal} kcal`}</Pastilla>
            <Pastilla variante="macro">{`P ${plato.totales.proteinaG} g`}</Pastilla>
            <Pastilla variante="macro">{`C ${plato.totales.carbohidratosG} g`}</Pastilla>
            <Pastilla variante="macro">{`G ${plato.totales.grasaG} g`}</Pastilla>
            <Pastilla variante="info">{`${textos.cantidad}: ${etiquetaCantidad(plato)}`}</Pastilla>
          </Box>
          <Box sx={{ overflowX: "auto" }}>
            <Table size="small" aria-label={columnas.componentes}>
              <TableHead>
                <TableRow>
                  <TableCell scope="col">{columnas.componente}</TableCell>
                  <TableCell scope="col" align="right">
                    {columnas.gramos}
                  </TableCell>
                  <TableCell scope="col" align="right">
                    {columnas.kcal}
                  </TableCell>
                  <TableCell scope="col" align="right">
                    {columnas.proteina}
                  </TableCell>
                  <TableCell scope="col" align="right">
                    {columnas.carbohidratos}
                  </TableCell>
                  <TableCell scope="col" align="right">
                    {columnas.grasa}
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {plato.componentes.map((componente) => (
                  <TableRow key={componente.nombre}>
                    <TableCell>{componente.nombre}</TableCell>
                    <TableCell align="right">{componente.gramos}</TableCell>
                    <TableCell align="right">{componente.kcal}</TableCell>
                    <TableCell align="right">{componente.proteinaG}</TableCell>
                    <TableCell align="right">{componente.carbohidratosG}</TableCell>
                    <TableCell align="right">{componente.grasaG}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Box>
          <Box>
            <Typography variant="h3" component="h3">
              {textos.ingredientes}
            </Typography>
            <Typography variant="cuerpo" component="p">
              {plato.ingredientes.length > 0
                ? plato.ingredientes.join(", ")
                : textos.sinIngredientes}
            </Typography>
          </Box>
          <Box>
            <Typography variant="h3" component="h3">
              {textos.alergenos}
            </Typography>
            <Typography variant="cuerpo" component="p">
              {plato.alergenos.length > 0 ? plato.alergenos.join(", ") : textos.sinAlergenos}
            </Typography>
          </Box>
        </Box>
      ) : null}
    </Ventana>
  );
}
