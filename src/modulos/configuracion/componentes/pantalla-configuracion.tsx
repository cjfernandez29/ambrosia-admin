"use client";

import Box from "@mui/material/Box";
import { ContenedorPantalla, EncabezadoConFecha, EstadoError } from "@/shared/componentes";
import { BloqueFranjas } from "./bloque-franjas";
import { BloqueMetodosPago } from "./bloque-metodos-pago";
import { BloquePedidos } from "./bloque-pedidos";
import { BloquePuntosRecojo } from "./bloque-puntos-recojo";
import { BloqueZonas } from "./bloque-zonas";
import { textosConfiguracion } from "./configuracion.textos";
import { useConfiguracion } from "./hooks/use-configuracion";
import { EsqueletoConfiguracion } from "./esqueleto-configuracion";

const columnas = { movil: "1fr", escritorio: "repeat(2, minmax(0, 1fr))" } as const;

export function PantallaConfiguracion() {
  const consulta = useConfiguracion();

  return (
    <ContenedorPantalla>
      <EncabezadoConFecha
        titulo={textosConfiguracion.titulo}
        descripcion={textosConfiguracion.descripcion}
      />
      {consulta.isPending ? <EsqueletoConfiguracion etiqueta={textosConfiguracion.cargando} /> : null}
      {consulta.isError ? (
        <EstadoError
          titulo={textosConfiguracion.errorCarga.titulo}
          texto={textosConfiguracion.errorCarga.texto}
          alReintentar={() => void consulta.refetch()}
        />
      ) : null}
      {consulta.data ? (
        <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: columnas, alignItems: "start" }}>
          <BloquePedidos inicial={consulta.data.pedidos} />
          <BloqueFranjas inicial={consulta.data.franjas} />
          <BloqueZonas inicial={consulta.data.zonas} />
          <BloquePuntosRecojo inicial={consulta.data.puntosRecojo} />
          <BloqueMetodosPago inicial={consulta.data.metodosPago} />
        </Box>
      ) : null}
    </ContenedorPantalla>
  );
}
