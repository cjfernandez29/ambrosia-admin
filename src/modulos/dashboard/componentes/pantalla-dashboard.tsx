"use client";

import Box from "@mui/material/Box";
import Skeleton from "@mui/material/Skeleton";
import Typography from "@mui/material/Typography";
import { ClipboardList, Wallet, Banknote } from "lucide-react";
import {
  ContenedorPantalla,
  EncabezadoConFecha,
  EstadoError,
  Tarjeta,
  TarjetaIndicador,
} from "@/shared/componentes";
import { RUTAS } from "@/shared/config/routes";
import { formatearPrecio } from "@/shared/utils/currency";
import { textosDashboard } from "./dashboard.textos";
import { BloquesPorEstado, GraficoPlatosMasPedidos, GraficoPorFranja } from "./graficos-dashboard";
import { useResumenDia } from "./hooks/use-resumen-dia";

const textos = textosDashboard;

export function PantallaDashboard() {
  const consulta = useResumenDia();
  const resumen = consulta.data;

  return (
    <ContenedorPantalla>
      <EncabezadoConFecha titulo={textos.titulo} />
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
      {resumen ? (
        <Box sx={{ display: "grid", gap: 1.5 }}>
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
              icono={ClipboardList}
              etiqueta={textos.indicadores.pedidos.etiqueta}
              valor={String(resumen.pedidos)}
              detalle={textos.indicadores.pedidos.detalle(resumen.entregados)}
            />
            <TarjetaIndicador
              icono={Banknote}
              tono="miel"
              etiqueta={textos.indicadores.ventas.etiqueta}
              valor={formatearPrecio(resumen.ventasCentimos)}
              detalle={textos.indicadores.ventas.detalle}
            />
            <TarjetaIndicador
              icono={Wallet}
              tono="destacado"
              etiqueta={textos.indicadores.pagos.etiqueta}
              valor={String(resumen.pagosPorConfirmar)}
              enlace={{ texto: textos.indicadores.pagos.enlace, href: RUTAS.pagos }}
            />
          </Box>
          <Tarjeta component="section">
            <Typography variant="h2" component="h2" sx={{ mb: 1.5 }}>
              {textos.porEstado.titulo}
            </Typography>
            <BloquesPorEstado porEstado={resumen.porEstado} />
          </Tarjeta>
          <Box
            sx={{
              display: "grid",
              gap: 1.5,
              alignItems: "stretch",
              gridTemplateColumns: { movil: "1fr", escritorio: "repeat(2, minmax(0, 1fr))" },
            }}
          >
            <Tarjeta component="section">
              <Typography variant="h2" component="h2" sx={{ mb: 1.5 }}>
                {textos.porFranja.titulo}
              </Typography>
              <GraficoPorFranja porFranja={resumen.porFranja} />
            </Tarjeta>
            <Tarjeta component="section">
              <Typography variant="h2" component="h2" sx={{ mb: 1.5 }}>
                {textos.platos.titulo}
              </Typography>
              {resumen.platosMasPedidos.length === 0 ? (
                <Typography variant="cuerpo" component="p">
                  {textos.platos.vacio}
                </Typography>
              ) : (
                <GraficoPlatosMasPedidos platos={resumen.platosMasPedidos} />
              )}
            </Tarjeta>
          </Box>
        </Box>
      ) : null}
    </ContenedorPantalla>
  );
}
