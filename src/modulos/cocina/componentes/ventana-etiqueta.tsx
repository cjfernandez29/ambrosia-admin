"use client";

import Box from "@mui/material/Box";
import GlobalStyles from "@mui/material/GlobalStyles";
import Typography from "@mui/material/Typography";
import { Printer } from "lucide-react";
import {
  BotonPrincipal,
  BotonSecundario,
  EsqueletoTarjeta,
  EstadoError,
  EtiquetaAlergia,
  Ventana,
} from "@/shared/componentes";
import { colores, pesosTitulo } from "@/styles";
import { imprimirEtiqueta } from "../aplicacion/imprimir-etiqueta";
import type { Etiqueta } from "../dominio/pedido-cocina";
import { textosCocina } from "./cocina.textos";
import { textoGramos, textoMililitros } from "./detalle-pedido-cocina";
import { useEtiqueta } from "./hooks/use-pedidos-cocina";
import { servicioImpresion } from "./hooks/repositorio";

const textos = textosCocina.etiqueta;
const ATRIBUTO_IMPRIMIBLE = "data-etiqueta-imprimible";

const estilosImpresion = {
  "@media print": {
    "@page": { size: "80mm 100mm", margin: 0 },
    "body *": { visibility: "hidden" },
    [`[${ATRIBUTO_IMPRIMIBLE}], [${ATRIBUTO_IMPRIMIBLE}] *`]: { visibility: "visible" },
    [`[${ATRIBUTO_IMPRIMIBLE}]`]: {
      position: "fixed",
      top: 0,
      left: 0,
      width: "80mm",
      height: "100mm",
      margin: 0,
      padding: "4mm",
      boxSizing: "border-box",
      border: "none",
      backgroundColor: colores.blanco,
      color: colores.verdeBosque,
    },
  },
} as const;

function ContenidoEtiqueta({ etiqueta }: { etiqueta: Etiqueta }) {
  const tipo = textosCocina.tarjeta.entrega[etiqueta.tipoEntrega];

  return (
    <Box
      {...{ [ATRIBUTO_IMPRIMIBLE]: "" }}
      sx={{
        width: "100%",
        maxWidth: 320,
        mx: "auto",
        minHeight: 400,
        p: 2,
        border: `2px dashed ${colores.bordeCampo}`,
        backgroundColor: colores.blanco,
        display: "grid",
        gap: 0.75,
        alignContent: "start",
      }}
    >
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
        <Typography variant="h3" component="p" sx={{ fontWeight: pesosTitulo.fuerte }}>
          {textos.marca}
        </Typography>
        <Typography variant="h3" component="p" sx={{ fontWeight: pesosTitulo.fuerte }}>
          {etiqueta.codigo}
        </Typography>
      </Box>
      <Typography variant="cuerpo" component="p" sx={{ fontWeight: 800 }}>
        {etiqueta.cliente}
      </Typography>
      <Typography variant="textoTabla" component="p">
        {textos.entrega(tipo, etiqueta.franja)}
      </Typography>
      {etiqueta.direccion ? (
        <Typography variant="textoTabla" component="p">
          {etiqueta.direccion}
        </Typography>
      ) : null}
      {etiqueta.referencia ? (
        <Typography variant="textoTabla" component="p">
          {`${textos.referencia} ${etiqueta.referencia}`}
        </Typography>
      ) : null}
      {etiqueta.alergias.length > 0 ? (
        <Box>
          <Typography variant="etiquetaAdmin" component="p">
            {textos.alergias}
          </Typography>
          <EtiquetaAlergia alergias={etiqueta.alergias} />
        </Box>
      ) : null}
      {etiqueta.nota ? (
        <Box>
          <Typography variant="etiquetaAdmin" component="p">
            {textos.notas}
          </Typography>
          <Typography variant="textoTabla" component="p">
            {etiqueta.nota}
          </Typography>
        </Box>
      ) : null}
      <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0, display: "grid", gap: 0.25 }}>
        <Typography variant="textoTabla" component="li" sx={{ fontWeight: 800 }}>
          {textoGramos(etiqueta.plato)}
        </Typography>
        <Typography variant="textoTabla" component="li" sx={{ fontWeight: 800 }}>
          {textoGramos(etiqueta.carbohidrato)}
        </Typography>
        {etiqueta.bebida ? (
          <Typography variant="textoTabla" component="li">
            {textoMililitros(etiqueta.bebida)}
          </Typography>
        ) : null}
        {etiqueta.ensalada ? (
          <Typography variant="textoTabla" component="li">
            {textoGramos(etiqueta.ensalada)}
          </Typography>
        ) : null}
        <Typography variant="textoTabla" component="li">
          {`${textos.cubiertos}: ${etiqueta.cubiertos ? textosCocina.tarjeta.si : textosCocina.tarjeta.no}`}
        </Typography>
      </Box>
    </Box>
  );
}

export interface PropsVentanaEtiqueta {
  pedidoId: string | null;
  alCerrar: () => void;
}

export function VentanaEtiqueta({ pedidoId, alCerrar }: PropsVentanaEtiqueta) {
  const consulta = useEtiqueta(pedidoId);

  return (
    <>
      <GlobalStyles styles={estilosImpresion} />
      <Ventana
        abierta={pedidoId !== null}
        alCerrar={alCerrar}
        titulo={textos.titulo}
        forma="completa-en-movil"
        ancho={460}
        acciones={
          <>
            <BotonSecundario onClick={alCerrar}>{textos.cerrar}</BotonSecundario>
            <BotonPrincipal
              icono={Printer}
              deshabilitado={!consulta.data}
              onClick={() => imprimirEtiqueta(servicioImpresion)}
            >
              {textos.imprimir}
            </BotonPrincipal>
          </>
        }
      >
        {consulta.isPending && pedidoId ? <EsqueletoTarjeta etiqueta={textos.cargando} alto={400} lineas={8} /> : null}
        {consulta.isError ? (
          <EstadoError texto={textos.error} alReintentar={() => void consulta.refetch()} />
        ) : null}
        {consulta.data ? <ContenidoEtiqueta etiqueta={consulta.data} /> : null}
      </Ventana>
    </>
  );
}
