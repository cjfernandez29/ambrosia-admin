"use client";

import Box from "@mui/material/Box";
import Skeleton from "@mui/material/Skeleton";
import Typography from "@mui/material/Typography";
import { PackageX } from "lucide-react";
import type { ReactNode } from "react";
import {
  BloqueAviso,
  BotonSecundario,
  BotonVolver,
  ContenedorPantalla,
  EstadoError,
  EstadoVacio,
  EtiquetaAlergia,
  Tarjeta,
} from "@/shared/componentes";
import { RUTAS } from "@/shared/config/routes";
import { ErrorNoEncontrado } from "@/shared/infraestructura/errors";
import { mensajeDeError } from "@/shared/infraestructura/mensaje-de-error";
import { formatearPrecio } from "@/shared/utils/currency";
import { formatearHoraLima } from "@/shared/utils/dates";
import {
  calcularEtapaPedido,
  transicionesDisponibles,
  type ItemPorcion,
  type PedidoAdmin,
} from "../dominio/pedido";
import { useCambiarEstadoPedido } from "./hooks/use-cambiar-estado-pedido";
import { usePedido } from "./hooks/use-pedidos";
import { PastillaEtapa } from "./pastilla-etapa";
import { textosPedidos } from "./pedidos.textos";

const textos = textosPedidos.detalle;

function Fila({ etiqueta, children }: { etiqueta: string; children: ReactNode }) {
  return (
    <Box sx={{ display: "grid", gap: 0.25 }}>
      <Typography variant="etiquetaAdmin" component="dt">
        {etiqueta}
      </Typography>
      <Typography variant="textoTabla" component="dd" sx={{ m: 0, fontWeight: 700 }}>
        {children}
      </Typography>
    </Box>
  );
}

function Bloque({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <Tarjeta component="section">
      <Typography variant="h3" component="h2" sx={{ mb: 1.25 }}>
        {titulo}
      </Typography>
      <Box component="dl" sx={{ m: 0, display: "grid", gap: 1.25 }}>
        {children}
      </Box>
    </Tarjeta>
  );
}

function enGramos(item: ItemPorcion | null): string {
  return item ? `${item.nombre} · ${textos.gramos(item.gramos)}` : textos.ninguno;
}

function enMililitros(item: ItemPorcion | null): string {
  return item ? `${item.nombre} · ${textos.mililitros(item.gramos)}` : textos.ninguno;
}

function CambiarEstado({ pedido }: { pedido: PedidoAdmin }) {
  const cambio = useCambiarEstadoPedido(pedido);
  const destinos = transicionesDisponibles(pedido);
  const etapa = calcularEtapaPedido(pedido);
  const mensaje = mensajeDeError(cambio.error, textos.errorCambio);

  return (
    <Tarjeta component="section">
      <Typography variant="h3" component="h2" sx={{ mb: 1.25 }}>
        {textos.cambiarEstado}
      </Typography>
      {destinos.length > 0 ? (
        <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
          {destinos.map((destino) => (
            <BotonSecundario
              key={destino}
              cargando={cambio.isPending && cambio.variables === destino}
              deshabilitado={cambio.isPending}
              onClick={() => cambio.mutate(destino)}
            >
              {textos.pasarA(textosPedidos.estados[destino])}
            </BotonSecundario>
          ))}
        </Box>
      ) : (
        <Typography variant="cuerpo" component="p">
          {textos.sinTransiciones[etapa]}
        </Typography>
      )}
      {mensaje ? (
        <Box role="alert" sx={{ mt: 1.5 }}>
          <BloqueAviso>{mensaje}</BloqueAviso>
        </Box>
      ) : null}
    </Tarjeta>
  );
}

function ContenidoDetalle({ pedido }: { pedido: PedidoAdmin }) {
  const etapa = calcularEtapaPedido(pedido);
  const { plato } = pedido;

  return (
    <Box sx={{ display: "grid", gap: 2 }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}>
        <Typography variant="tituloPagina" component="h1" sx={{ flex: 1, minWidth: 0 }}>
          {textos.titulo(pedido.codigo)}
        </Typography>
        <PastillaEtapa etapa={etapa} />
      </Box>
      <Typography variant="cuerpo" component="p">
        {`${pedido.cliente.nombre} · ${formatearHoraLima(new Date(pedido.creadoEn))}`}
      </Typography>
      {pedido.alergias.length > 0 || pedido.nota ? (
        <Box sx={{ display: "grid", gap: 1 }}>
          {pedido.alergias.length > 0 ? (
            <BloqueAviso titulo={textos.alergias}>
              <EtiquetaAlergia alergias={pedido.alergias} />
            </BloqueAviso>
          ) : null}
          {pedido.nota ? <BloqueAviso titulo={textos.notas}>{pedido.nota}</BloqueAviso> : null}
        </Box>
      ) : null}
      <Box
        sx={{
          display: "grid",
          gap: 2,
          alignItems: "start",
          gridTemplateColumns: { movil: "1fr", escritorio: "repeat(2, minmax(0, 1fr))" },
        }}
      >
        <Bloque titulo={textos.plato}>
          <Fila etiqueta={textos.plato}>{`${plato.nombre} · ${textos.gramos(plato.gramos)}`}</Fila>
          <Fila etiqueta={textos.carbohidratos}>{enGramos(plato.carbohidrato)}</Fila>
          <Fila etiqueta={textos.bebida}>{enMililitros(plato.bebida)}</Fila>
          <Fila etiqueta={textos.ensalada}>{enGramos(plato.ensalada)}</Fila>
          <Fila etiqueta={textos.cubiertos}>{plato.cubiertos ? textos.si : textos.no}</Fila>
          <Fila etiqueta={textos.extras}>
            {plato.extras.length > 0 ? plato.extras.join(", ") : textos.ninguno}
          </Fila>
        </Bloque>
        <Bloque titulo={textos.entrega}>
          <Fila etiqueta={textos.entrega}>
            {pedido.tipoEntrega === "delivery"
              ? textos.entregaDelivery(pedido.franja)
              : textos.entregaRecojo(pedido.franja)}
          </Fila>
          {pedido.direccion ? <Fila etiqueta={textos.direccion}>{pedido.direccion}</Fila> : null}
          {pedido.referencia ? <Fila etiqueta={textos.referencia}>{pedido.referencia}</Fila> : null}
          <Fila etiqueta={textos.repartidor}>
            {pedido.repartidor?.nombre ?? textos.sinRepartidor}
          </Fila>
          <Fila etiqueta={textos.telefono}>{pedido.cliente.telefono}</Fila>
        </Bloque>
        <Bloque titulo={textos.pago}>
          <Fila etiqueta={textos.metodo}>{textosPedidos.metodos[pedido.pago.metodo]}</Fila>
          <Fila etiqueta={textos.estadoPago}>{textos.pagoEstados[pedido.pago.estado]}</Fila>
          <Fila etiqueta={textos.monto}>{formatearPrecio(pedido.pago.montoCentimos)}</Fila>
          {pedido.pago.numeroOperacion ? (
            <Fila etiqueta={textos.numeroOperacion}>{pedido.pago.numeroOperacion}</Fila>
          ) : null}
          <Fila etiqueta={textos.total}>{formatearPrecio(pedido.totalCentimos)}</Fila>
        </Bloque>
        <CambiarEstado pedido={pedido} />
      </Box>
      <Tarjeta component="section">
        <Typography variant="h3" component="h2" sx={{ mb: 1 }}>
          {textos.historial}
        </Typography>
        <Box component="ol" sx={{ m: 0, pl: 2.5, display: "grid", gap: 0.5 }}>
          {pedido.historialEstados.map((cambio) => (
            <Typography key={`${cambio.estado}-${cambio.en}`} variant="textoTabla" component="li">
              {`${textosPedidos.estados[cambio.estado]} · ${formatearHoraLima(new Date(cambio.en))}`}
            </Typography>
          ))}
        </Box>
      </Tarjeta>
    </Box>
  );
}

export function PantallaDetallePedido({ id }: { id: string }) {
  const consulta = usePedido(id);

  return (
    <ContenedorPantalla>
      <Box sx={{ mb: 1.5 }}>
        <BotonVolver href={RUTAS.pedidos}>{textos.volver}</BotonVolver>
      </Box>
      {consulta.isPending ? (
        <Skeleton variant="rounded" height={420} role="status" aria-label={textos.cargando} />
      ) : null}
      {consulta.error instanceof ErrorNoEncontrado ? (
        <EstadoVacio
          icono={PackageX}
          titulo={textos.noEncontrado.titulo}
          texto={textos.noEncontrado.texto}
        />
      ) : null}
      {consulta.isError && !(consulta.error instanceof ErrorNoEncontrado) ? (
        <EstadoError
          titulo={textos.errorCarga.titulo}
          texto={textos.errorCarga.texto}
          alReintentar={() => void consulta.refetch()}
        />
      ) : null}
      {consulta.data ? <ContenidoDetalle pedido={consulta.data} /> : null}
    </ContenedorPantalla>
  );
}
