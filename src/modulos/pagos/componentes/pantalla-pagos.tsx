"use client";

import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { Wallet } from "lucide-react";
import dynamic from "next/dynamic";
import { useState } from "react";
import {
  CampoTexto,
  ContenedorPantalla,
  EncabezadoConFecha,
  EstadoError,
  EstadoVacio,
  Paginacion,
  TablaPaginada,
  type ColumnaTabla,
} from "@/shared/componentes";
import { useMontadaAlAbrir } from "@/shared/hooks";
import { formatearPrecio } from "@/shared/utils/currency";
import { claveDiaLima } from "@/shared/utils/dates";
import {
  TAMANO_PAGINA_CONFIRMADOS,
  TAMANO_PAGINA_PENDIENTES,
  type PagoConfirmado,
  type PagoPendiente,
} from "../dominio/pago";
import { usePagosConfirmados, usePagosPendientes } from "./hooks/use-pagos";
import { useResolverPago } from "./hooks/use-resolver-pago";
import { textosPagos } from "./pagos.textos";
import { TarjetaPagoPendiente } from "./tarjeta-pago-pendiente";
import type { PagoAmpliado } from "./ventana-captura";
import { VentanaRechazo } from "./ventana-rechazo";
import { EsqueletoPagosConfirmados, EsqueletoPagosPendientes } from "./esqueleto-pagos";

const textos = textosPagos;

const VentanaCaptura = dynamic(() => import("./ventana-captura").then((m) => m.VentanaCaptura));

const columnas: ColumnaTabla<PagoConfirmado>[] = [
  {
    id: "pedido",
    encabezado: textos.confirmados.columnas.pedido,
    esencial: true,
    celda: (fila) => fila.codigo,
  },
  {
    id: "cliente",
    encabezado: textos.confirmados.columnas.cliente,
    celda: (fila) => fila.cliente,
  },
  {
    id: "pago",
    encabezado: textos.confirmados.columnas.pago,
    celda: (fila) => textos.metodos[fila.metodo],
  },
  {
    id: "total",
    encabezado: textos.confirmados.columnas.total,
    alinear: "right",
    esencial: true,
    celda: (fila) => formatearPrecio(fila.totalCentimos),
  },
];

function PagosConfirmados() {
  const [hoy] = useState(() => claveDiaLima(new Date()));
  const [dia, setDia] = useState(hoy);
  const [pagina, setPagina] = useState(1);
  const consulta = usePagosConfirmados({ dia, pagina });
  const datos = consulta.data;

  return (
    <Box component="section" aria-labelledby="titulo-confirmados" sx={{ mt: 4 }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 2, flexWrap: "wrap", mb: 1.5 }}>
        <Typography id="titulo-confirmados" variant="h2" component="h2" sx={{ flex: 1 }}>
          {textos.confirmados.titulo}
        </Typography>
        <CampoTexto
          label={textos.confirmados.dia}
          type="date"
          value={dia}
          onChange={(evento) => {
            if (evento.target.value) {
              setDia(evento.target.value);
              setPagina(1);
            }
          }}
          slotProps={{ htmlInput: { max: hoy }, inputLabel: { shrink: true } }}
        />
      </Box>
      {consulta.isPending ? (
        <EsqueletoPagosConfirmados etiqueta={textos.confirmados.cargando} />
      ) : null}
      {consulta.isError ? (
        <EstadoError
          texto={textos.confirmados.errorCarga}
          alReintentar={() => void consulta.refetch()}
        />
      ) : null}
      {datos ? (
        <TablaPaginada
          titulo={textos.confirmados.titulo}
          columnas={columnas}
          filas={datos.items}
          claveFila={(fila) => fila.pedidoId}
          textoVacio={textos.confirmados.vacio}
          paginacion={{
            total: datos.total,
            porPagina: TAMANO_PAGINA_CONFIRMADOS,
            pagina: datos.pagina,
            unidad: textos.confirmados.unidad,
            onCambiar: setPagina,
          }}
        />
      ) : null}
    </Box>
  );
}

export function PantallaPagos() {
  const [pagina, setPagina] = useState(1);
  const consulta = usePagosPendientes(pagina);
  const { confirmar, rechazar } = useResolverPago();
  const [ampliado, setAmpliado] = useState<PagoAmpliado | null>(null);
  const capturaMontada = useMontadaAlAbrir(ampliado !== null);
  const [porRechazar, setPorRechazar] = useState<PagoPendiente | null>(null);
  const pendientes = consulta.data?.items ?? [];
  const total = consulta.data?.total ?? 0;
  const ultimaPagina = Math.max(1, Math.ceil(total / TAMANO_PAGINA_PENDIENTES));
  if (consulta.data && pagina > ultimaPagina) setPagina(ultimaPagina);
  const ocupado = confirmar.isPending || rechazar.isPending;

  return (
    <ContenedorPantalla>
      <EncabezadoConFecha titulo={textos.titulo} descripcion={textos.descripcion} />
      <Box component="section" aria-labelledby="titulo-pendientes">
        <Box sx={{ display: "flex", alignItems: "baseline", gap: 1.5, mb: 1.5 }}>
          <Typography id="titulo-pendientes" variant="h2" component="h2">
            {textos.pendientes.titulo}
          </Typography>
          <Typography variant="etiqueta" component="p" role="status" aria-live="polite">
            {consulta.data ? textos.pendientes.contador(total) : ""}
          </Typography>
        </Box>
        {consulta.isPending ? (
          <EsqueletoPagosPendientes etiqueta={textos.pendientes.cargando} />
        ) : null}
        {consulta.isError ? (
          <EstadoError
            titulo={textos.pendientes.errorCarga.titulo}
            texto={textos.pendientes.errorCarga.texto}
            alReintentar={() => void consulta.refetch()}
          />
        ) : null}
        {consulta.data && total === 0 ? (
          <EstadoVacio icono={Wallet} titulo={textos.pendientes.vacio} />
        ) : null}
        {pendientes.length > 0 ? (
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
            {pendientes.map((pago) => (
              <TarjetaPagoPendiente
                key={pago.pedidoId}
                pago={pago}
                ocupado={ocupado}
                confirmando={confirmar.isPending && confirmar.variables === pago.pedidoId}
                alAmpliar={() => setAmpliado({ pedidoId: pago.pedidoId, codigo: pago.codigo })}
                alConfirmar={() => confirmar.mutate(pago.pedidoId)}
                alRechazar={() => setPorRechazar(pago)}
              />
            ))}
          </Box>
        ) : null}
        {total > TAMANO_PAGINA_PENDIENTES ? (
          <Box sx={{ mt: 2 }}>
            <Paginacion
              total={total}
              porPagina={TAMANO_PAGINA_PENDIENTES}
              pagina={Math.min(pagina, ultimaPagina)}
              unidad={textos.pendientes.unidad}
              onCambiar={setPagina}
            />
          </Box>
        ) : null}
      </Box>
      <PagosConfirmados />
      {capturaMontada ? (
        <VentanaCaptura pago={ampliado} alCerrar={() => setAmpliado(null)} />
      ) : null}
      <VentanaRechazo
        pago={porRechazar}
        rechazando={rechazar.isPending}
        alCancelar={() => setPorRechazar(null)}
        alConfirmar={(motivo) => {
          if (!porRechazar) return;
          rechazar.mutate(
            { pedidoId: porRechazar.pedidoId, motivo },
            { onSettled: () => setPorRechazar(null) },
          );
        }}
      />
    </ContenedorPantalla>
  );
}
