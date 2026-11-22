"use client";

import Box from "@mui/material/Box";
import Radio from "@mui/material/Radio";
import RadioGroup from "@mui/material/RadioGroup";
import FormControlLabel from "@mui/material/FormControlLabel";
import Typography from "@mui/material/Typography";
import { useState } from "react";
import {
  BloqueAviso,
  BotonPrincipal,
  BotonSecundario,
  Cargando,
  EstadoError,
  Ventana,
} from "@/shared/componentes";
import type { PedidoListo, Repartidor } from "../dominio/entrega";
import { textosEntregas } from "./entregas.textos";
import { useRepartidoresActivos } from "./hooks/use-asignar-entregas";

const textos = textosEntregas.asignar.ventana;

export interface PropsVentanaAsignarRepartidor {
  pedido: PedidoListo | null;
  asignando: boolean;
  alAsignar: (repartidor: Repartidor) => void;
  alCancelar: () => void;
}

export function VentanaAsignarRepartidor({
  pedido,
  asignando,
  alAsignar,
  alCancelar,
}: PropsVentanaAsignarRepartidor) {
  const consulta = useRepartidoresActivos(pedido !== null);
  const [elegido, setElegido] = useState<string>("");
  const repartidores = consulta.data ?? [];
  const seleccionado = repartidores.find(({ id }) => id === elegido) ?? null;
  const sinDireccion = pedido !== null && !pedido.direccion;

  return (
    <Ventana
      abierta={pedido !== null}
      alCerrar={alCancelar}
      titulo={textos.titulo}
      subtitulo={pedido ? textos.texto(pedido.codigo) : undefined}
      ancho={480}
      acciones={
        <>
          <BotonSecundario onClick={alCancelar}>{textos.cancelar}</BotonSecundario>
          <BotonPrincipal
            cargando={asignando}
            deshabilitado={!seleccionado || sinDireccion}
            onClick={() => seleccionado && alAsignar(seleccionado)}
          >
            {textos.asignar}
          </BotonPrincipal>
        </>
      }
    >
      <Box sx={{ display: "grid", gap: 1.5 }}>
        {sinDireccion ? <BloqueAviso>{textos.sinDireccion}</BloqueAviso> : null}
        {consulta.isPending && pedido ? <Cargando etiqueta={textos.cargando} /> : null}
        {consulta.isError ? (
          <EstadoError texto={textos.error} alReintentar={() => void consulta.refetch()} />
        ) : null}
        {consulta.data && repartidores.length === 0 ? (
          <Typography variant="cuerpo" component="p" role="status">
            {textos.sinRepartidores}
          </Typography>
        ) : null}
        {repartidores.length > 0 ? (
          <RadioGroup
            aria-label={textos.repartidores}
            value={elegido}
            onChange={(evento) => setElegido(evento.target.value)}
          >
            {repartidores.map((repartidor) => (
              <FormControlLabel
                key={repartidor.id}
                value={repartidor.id}
                control={<Radio />}
                label={repartidor.nombre}
              />
            ))}
          </RadioGroup>
        ) : null}
      </Box>
    </Ventana>
  );
}
