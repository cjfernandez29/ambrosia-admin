"use client";

import Box from "@mui/material/Box";
import Skeleton from "@mui/material/Skeleton";
import { Bike, CircleCheck, Truck } from "lucide-react";
import { useState } from "react";
import {
  Confirmacion,
  ContenedorPantalla,
  EncabezadoConFecha,
  EstadoError,
  EstadoVacio,
  TarjetaIndicador,
} from "@/shared/componentes";
import type { EntregaRepartidor } from "../dominio/entrega";
import { textosEntregas } from "./entregas.textos";
import { useMarcarEntregado, useMisEntregas } from "./hooks/use-mis-entregas";
import { TarjetaEntrega } from "./tarjeta-entrega";

const textos = textosEntregas.misEntregas;

export function PantallaMisEntregas() {
  const consulta = useMisEntregas();
  const marcar = useMarcarEntregado();
  const [porMarcar, setPorMarcar] = useState<EntregaRepartidor | null>(null);
  const datos = consulta.data;

  return (
    <ContenedorPantalla>
      <EncabezadoConFecha titulo={textos.titulo} descripcion={textos.descripcion} />
      {consulta.isPending ? (
        <Skeleton variant="rounded" height={260} role="status" aria-label={textos.cargando} />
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
              gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
              maxWidth: { escritorio: 640 },
            }}
          >
            <TarjetaIndicador
              icono={Truck}
              etiqueta={textos.indicadores.porEntregar}
              valor={String(datos.porEntregar)}
            />
            <TarjetaIndicador
              icono={CircleCheck}
              tono="miel"
              etiqueta={textos.indicadores.entregadosHoy}
              valor={String(datos.entregadosHoy)}
            />
          </Box>
          {datos.entregas.length === 0 ? (
            <EstadoVacio icono={Bike} titulo={textos.vacio} />
          ) : (
            <Box
              sx={{
                display: "grid",
                gap: 2,
                alignItems: "start",
                gridTemplateColumns: {
                  movil: "1fr",
                  tablet: "repeat(2, minmax(0, 1fr))",
                  escritorio: "repeat(3, minmax(0, 1fr))",
                },
              }}
            >
              {datos.entregas.map((entrega) => (
                <TarjetaEntrega
                  key={entrega.id}
                  entrega={entrega}
                  ocupado={marcar.isPending}
                  alMarcarEntregado={() => setPorMarcar(entrega)}
                />
              ))}
            </Box>
          )}
        </Box>
      ) : null}
      <Confirmacion
        abierta={porMarcar !== null}
        titulo={textos.confirmacion.titulo}
        texto={textos.confirmacion.texto(porMarcar?.codigo ?? "", porMarcar?.cliente.nombre ?? "")}
        confirmar={textos.confirmacion.confirmar}
        cancelar={textos.confirmacion.cancelar}
        confirmando={marcar.isPending}
        alCancelar={() => setPorMarcar(null)}
        alConfirmar={() => {
          if (!porMarcar) return;
          marcar.mutate(porMarcar.id, { onSettled: () => setPorMarcar(null) });
        }}
      />
    </ContenedorPantalla>
  );
}
