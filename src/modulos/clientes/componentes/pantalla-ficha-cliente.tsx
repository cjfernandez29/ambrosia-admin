"use client";

import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { UserX } from "lucide-react";
import {
  AvatarIniciales,
  BotonVolver,
  ContenedorPantalla,
  EstadoError,
  EstadoVacio,
  EtiquetaAlergia,
  Pastilla,
  Tarjeta,
} from "@/shared/componentes";
import { RUTAS } from "@/shared/config/routes";
import { ErrorNoEncontrado } from "@/shared/infraestructura/errors";
import { formatearFechaCorta } from "@/shared/utils/dates";
import { calcularIniciales } from "@/shared/utils/initials";
import type { ClienteFicha } from "../dominio/cliente";
import { textosClientes } from "./clientes.textos";
import { useCliente, usePrecargarComentariosCliente } from "./hooks/use-clientes";
import { PestanasFicha } from "./pestanas-ficha";
import { EsqueletoFichaCliente } from "./esqueleto-ficha-cliente";

const textos = textosClientes.ficha;

function Dato({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  return (
    <Box>
      <Typography variant="etiquetaAdmin" component="dt">
        {etiqueta}
      </Typography>
      <Typography variant="textoTabla" component="dd" sx={{ m: 0, fontWeight: 700 }}>
        {valor}
      </Typography>
    </Box>
  );
}

function ContenidoFicha({ cliente }: { cliente: ClienteFicha }) {
  return (
    <Box sx={{ display: "grid", gap: 2 }}>
      <Tarjeta component="section">
        <Box sx={{ display: "grid", gap: 2 }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
            <AvatarIniciales iniciales={calcularIniciales(cliente.nombre)} />
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="h1" component="h1">
                {cliente.nombre}
              </Typography>
              <Typography variant="etiqueta" component="p">
                {textos.clienteDesde(formatearFechaCorta(new Date(cliente.registradoEn)))}
              </Typography>
            </Box>
          </Box>
          <Box
            component="dl"
            sx={{
              m: 0,
              display: "grid",
              gap: 1.5,
              gridTemplateColumns: {
                movil: "repeat(2, minmax(0, 1fr))",
                tablet: "repeat(5, minmax(0, 1fr))",
              },
            }}
          >
            <Dato etiqueta={textos.sexo} valor={textosClientes.sexos[cliente.sexo]} />
            <Dato etiqueta={textos.talla} valor={textos.tallaValor(cliente.tallaCm)} />
            <Dato etiqueta={textos.peso} valor={textos.pesoValor(cliente.pesoKg)} />
            <Dato etiqueta={textos.objetivo} valor={textosClientes.objetivos[cliente.objetivo]} />
            <Dato etiqueta={textos.comidas} valor={String(cliente.comidasPorDia)} />
          </Box>
        </Box>
      </Tarjeta>
      <Box
        sx={{
          display: "grid",
          gap: 2,
          gridTemplateColumns: { movil: "1fr", escritorio: "repeat(3, minmax(0, 1fr))" },
        }}
      >
        <Tarjeta component="section">
          <Typography variant="h3" component="h2" sx={{ mb: 1 }}>
            {textos.alergias}
          </Typography>
          {cliente.alergias.length > 0 ? (
            <EtiquetaAlergia alergias={cliente.alergias} />
          ) : (
            <Typography variant="cuerpo" component="p">
              {textos.sinAlergias}
            </Typography>
          )}
        </Tarjeta>
        <Tarjeta component="section">
          <Typography variant="h3" component="h2" sx={{ mb: 1 }}>
            {textos.noMeGusta}
          </Typography>
          {cliente.noMeGusta.length > 0 ? (
            <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.75 }}>
              {cliente.noMeGusta.map((alimento) => (
                <Pastilla key={alimento} variante="info">
                  {alimento}
                </Pastilla>
              ))}
            </Box>
          ) : (
            <Typography variant="cuerpo" component="p">
              {textos.sinNoMeGusta}
            </Typography>
          )}
        </Tarjeta>
        <Tarjeta component="section">
          <Typography variant="h3" component="h2" sx={{ mb: 1 }}>
            {textos.control}
          </Typography>
          <Typography variant="cuerpo" component="p">
            {cliente.controlHoy.hecho
              ? textos.controlHecho(cliente.controlHoy.almuerzoKcal)
              : textos.controlPendiente}
          </Typography>
        </Tarjeta>
      </Box>
      <Tarjeta component="section">
        <PestanasFicha id={cliente.id} />
      </Tarjeta>
    </Box>
  );
}

export function PantallaFichaCliente({ id }: { id: string }) {
  const consulta = useCliente(id);
  usePrecargarComentariosCliente(id);

  return (
    <ContenedorPantalla>
      <Box sx={{ mb: 1.5 }}>
        <BotonVolver href={RUTAS.clientes}>{textos.volver}</BotonVolver>
      </Box>
      {consulta.isPending ? (
        <EsqueletoFichaCliente etiqueta={textos.cargando} />
      ) : null}
      {consulta.error instanceof ErrorNoEncontrado ? (
        <EstadoVacio
          icono={UserX}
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
      {consulta.data ? <ContenidoFicha cliente={consulta.data} /> : null}
    </ContenedorPantalla>
  );
}
