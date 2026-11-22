"use client";

import Box from "@mui/material/Box";
import Skeleton from "@mui/material/Skeleton";
import Typography from "@mui/material/Typography";
import { Wallet } from "lucide-react";
import { useState } from "react";
import {
  CampoTexto,
  ContenedorPantalla,
  EncabezadoConFecha,
  EstadoError,
  EstadoVacio,
  TablaPaginada,
  type ColumnaTabla,
} from "@/shared/componentes";
import { formatearPrecio } from "@/shared/utils/currency";
import { claveDiaLima } from "@/shared/utils/dates";
import {
  TAMANO_PAGINA_CONFIRMADOS,
  type PagoConfirmado,
  type PagoPendiente,
} from "../dominio/pago";
import { usePagosConfirmados, usePagosPendientes } from "./hooks/use-pagos";
import { useResolverPago } from "./hooks/use-resolver-pago";
import { textosPagos } from "./pagos.textos";
import { TarjetaPagoPendiente } from "./tarjeta-pago-pendiente";
import { VentanaCaptura } from "./ventana-captura";
import { VentanaRechazo } from "./ventana-rechazo";

const textos = textosPagos;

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
        <Skeleton
          variant="rounded"
          height={240}
          role="status"
          aria-label={textos.confirmados.cargando}
        />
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
  const consulta = usePagosPendientes();
  const { confirmar, rechazar } = useResolverPago();
  const [ampliado, setAmpliado] = useState<PagoPendiente | null>(null);
  const [porRechazar, setPorRechazar] = useState<PagoPendiente | null>(null);
  const pendientes = consulta.data ?? [];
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
            {consulta.data ? textos.pendientes.contador(pendientes.length) : ""}
          </Typography>
        </Box>
        {consulta.isPending ? (
          <Skeleton
            variant="rounded"
            height={260}
            role="status"
            aria-label={textos.pendientes.cargando}
          />
        ) : null}
        {consulta.isError ? (
          <EstadoError
            titulo={textos.pendientes.errorCarga.titulo}
            texto={textos.pendientes.errorCarga.texto}
            alReintentar={() => void consulta.refetch()}
          />
        ) : null}
        {consulta.data && pendientes.length === 0 ? (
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
                alAmpliar={() => setAmpliado(pago)}
                alConfirmar={() => confirmar.mutate(pago.pedidoId)}
                alRechazar={() => setPorRechazar(pago)}
              />
            ))}
          </Box>
        ) : null}
      </Box>
      <PagosConfirmados />
      <VentanaCaptura pago={ampliado} alCerrar={() => setAmpliado(null)} />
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
