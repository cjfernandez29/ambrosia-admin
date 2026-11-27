"use client";

import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { Truck } from "lucide-react";
import dynamic from "next/dynamic";
import { useState } from "react";
import {
  ContenedorPantalla,
  EncabezadoConFecha,
  EstadoError,
  EstadoVacio,
} from "@/shared/componentes";
import { useMontadaAlAbrir } from "@/shared/hooks";
import type { PedidoListo } from "../dominio/entrega";
import { textosEntregas } from "./entregas.textos";
import { useAccionesAsignar, usePedidosListos } from "./hooks/use-asignar-entregas";
import { TarjetaPedidoListo } from "./tarjeta-pedido-listo";
import { EsqueletoEntregas } from "./esqueleto-entregas";

const textos = textosEntregas.asignar;

const VentanaAsignarRepartidor = dynamic(() =>
  import("./ventana-asignar-repartidor").then((modulo) => modulo.VentanaAsignarRepartidor),
);

export function PantallaAsignarEntregas() {
  const consulta = usePedidosListos();
  const { entregaDirecta, asignar } = useAccionesAsignar();
  const [paraAsignar, setParaAsignar] = useState<PedidoListo | null>(null);
  const pedidos = consulta.data ?? [];
  const ocupado = entregaDirecta.isPending || asignar.isPending;
  const ventanaMontada = useMontadaAlAbrir(paraAsignar !== null);

  return (
    <ContenedorPantalla>
      <EncabezadoConFecha titulo={textos.titulo} descripcion={textos.descripcion} />
      <Box component="section" aria-labelledby="titulo-listos">
        <Box sx={{ display: "flex", alignItems: "baseline", gap: 1.5, mb: 1.5 }}>
          <Typography id="titulo-listos" variant="h2" component="h2">
            {textos.listos}
          </Typography>
          <Typography variant="etiqueta" component="p" role="status" aria-live="polite">
            {consulta.data ? textos.contador(pedidos.length) : ""}
          </Typography>
        </Box>
        {consulta.isPending ? <EsqueletoEntregas etiqueta={textos.cargando} /> : null}
        {consulta.isError ? (
          <EstadoError
            titulo={textos.errorCarga.titulo}
            texto={textos.errorCarga.texto}
            alReintentar={() => void consulta.refetch()}
          />
        ) : null}
        {consulta.data && pedidos.length === 0 ? (
          <EstadoVacio icono={Truck} titulo={textos.vacio} />
        ) : null}
        {pedidos.length > 0 ? (
          <Box
            sx={{
              display: "grid",
              gap: 2,
              alignItems: "start",
              gridTemplateColumns: {
                movil: "1fr",
                tablet: "repeat(2, minmax(0, 1fr))",
                escritorio: "repeat(3, minmax(0, 1fr))",
                escritorioAmplio: "repeat(4, minmax(0, 1fr))",
              },
            }}
          >
            {pedidos.map((pedido) => (
              <TarjetaPedidoListo
                key={pedido.id}
                pedido={pedido}
                ocupado={ocupado}
                alEntregaDirecta={() => entregaDirecta.mutate(pedido.id)}
                alDelivery={() => setParaAsignar(pedido)}
              />
            ))}
          </Box>
        ) : null}
      </Box>
      {ventanaMontada ? (
        <VentanaAsignarRepartidor
          key={paraAsignar?.id ?? "ninguno"}
          pedido={paraAsignar}
          asignando={asignar.isPending}
          alCancelar={() => setParaAsignar(null)}
          alAsignar={(repartidor) => {
            if (!paraAsignar) return;
            asignar.mutate(
              {
                pedidoId: paraAsignar.id,
                repartidorId: repartidor.id,
                repartidor: repartidor.nombre,
              },
              { onSettled: () => setParaAsignar(null) },
            );
          }}
        />
      ) : null}
    </ContenedorPantalla>
  );
}
