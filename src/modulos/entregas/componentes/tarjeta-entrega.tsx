"use client";

import Box from "@mui/material/Box";
import Link from "@mui/material/Link";
import Typography from "@mui/material/Typography";
import { Phone } from "lucide-react";
import { BotonPrincipal, Icono, Pastilla, Tarjeta } from "@/shared/componentes";
import { enlaceTelefono, type EntregaRepartidor } from "../dominio/entrega";
import { textosEntregas } from "./entregas.textos";

const textos = textosEntregas.misEntregas.tarjeta;

export interface PropsTarjetaEntrega {
  entrega: EntregaRepartidor;
  ocupado: boolean;
  alMarcarEntregado: () => void;
}

function Dato({ etiqueta, valor }: { etiqueta: string; valor: string | null }) {
  return (
    <Box sx={{ display: "grid", gap: 0.25 }}>
      <Typography variant="etiquetaAdmin" component="dt">
        {etiqueta}
      </Typography>
      <Typography variant="textoTabla" component="dd" sx={{ m: 0, fontWeight: 700 }}>
        {valor ?? textos.sinDato}
      </Typography>
    </Box>
  );
}

export function TarjetaEntrega({ entrega, ocupado, alMarcarEntregado }: PropsTarjetaEntrega) {
  const enlace = enlaceTelefono(entrega.cliente.telefono);

  return (
    <Tarjeta component="article">
      <Box sx={{ display: "grid", gap: 1.25 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap" }}>
          <Typography variant="h3" component="h3" sx={{ flex: 1 }}>
            {textos.pedido(entrega.codigo)}
          </Typography>
          <Pastilla variante="info">{textos.enCamino}</Pastilla>
        </Box>
        <Typography variant="cuerpo" component="p" sx={{ fontWeight: 700 }}>
          {entrega.cliente.nombre}
        </Typography>
        <Box component="dl" sx={{ m: 0, display: "grid", gap: 1 }}>
          <Dato etiqueta={textos.plato} valor={entrega.plato} />
          <Dato etiqueta={textos.direccion} valor={entrega.direccion} />
          <Dato etiqueta={textos.referencia} valor={entrega.referencia} />
        </Box>
        <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap", alignItems: "center" }}>
          {enlace ? (
            <Link
              href={enlace}
              aria-label={textos.llamarA(entrega.cliente.nombre)}
              sx={{
                display: "inline-flex",
                alignItems: "center",
                gap: 0.75,
                minHeight: 44,
                px: 1.5,
                fontWeight: 800,
              }}
            >
              <Icono icono={Phone} />
              {textos.llamar}
            </Link>
          ) : null}
          <BotonPrincipal deshabilitado={ocupado} onClick={alMarcarEntregado}>
            {textos.marcarEntregado}
          </BotonPrincipal>
        </Box>
      </Box>
    </Tarjeta>
  );
}
