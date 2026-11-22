"use client";

import Box from "@mui/material/Box";
import Skeleton from "@mui/material/Skeleton";
import { ContenedorPantalla, EncabezadoConFecha, EstadoError } from "@/shared/componentes";
import { BloqueDatosDemo } from "./bloque-datos-demo";
import { BloqueFranjas } from "./bloque-franjas";
import { BloqueMetodosPago } from "./bloque-metodos-pago";
import { BloquePedidos } from "./bloque-pedidos";
import { BloquePuntosRecojo } from "./bloque-puntos-recojo";
import { BloqueZonas } from "./bloque-zonas";
import { textosConfiguracion } from "./configuracion.textos";
import { useConfiguracion } from "./hooks/use-configuracion";
import { hayReiniciadorDeDatos } from "./hooks/use-reiniciar-datos";

const columnas = { movil: "1fr", escritorio: "repeat(2, minmax(0, 1fr))" } as const;

function Esqueleto() {
  return (
    <Box
      aria-busy
      aria-label={textosConfiguracion.cargando}
      sx={{ display: "grid", gap: 2, gridTemplateColumns: columnas }}
    >
      {[0, 1, 2, 3, 4].map((indice) => (
        <Skeleton key={indice} variant="rounded" height={230} />
      ))}
    </Box>
  );
}

export function PantallaConfiguracion() {
  const consulta = useConfiguracion();

  return (
    <ContenedorPantalla>
      <EncabezadoConFecha
        titulo={textosConfiguracion.titulo}
        descripcion={textosConfiguracion.descripcion}
      />
      {consulta.isPending ? <Esqueleto /> : null}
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
          <BloquePuntosRecojo puntos={consulta.data.puntosRecojo} />
          <BloqueMetodosPago inicial={consulta.data.metodosPago} />
          {hayReiniciadorDeDatos ? <BloqueDatosDemo /> : null}
        </Box>
      ) : null}
    </ContenedorPantalla>
  );
}
