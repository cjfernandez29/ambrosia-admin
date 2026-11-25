import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { useId, type ReactNode } from "react";
import { BloqueAviso, Tarjeta } from "@/shared/componentes";
import { mensajeDeError } from "@/shared/infraestructura/mensaje-de-error";
import { textosConfiguracion } from "./configuracion.textos";

export interface PropsTarjetaBloque {
  titulo: string;
  texto: string;
  error?: unknown;
  accion: ReactNode;
  accionSecundaria?: ReactNode;
  children: ReactNode;
}

export function TarjetaBloque({
  titulo,
  texto,
  error,
  accion,
  accionSecundaria,
  children,
}: PropsTarjetaBloque) {
  const idTitulo = useId();
  const mensaje = mensajeDeError(error, textosConfiguracion.errorGuardar);

  return (
    <Tarjeta component="section">
      <Box
        role="group"
        aria-labelledby={idTitulo}
        sx={{ display: "flex", flexDirection: "column", gap: 2 }}
      >
        <Box>
          <Typography id={idTitulo} variant="h2" component="h2">
            {titulo}
          </Typography>
          <Typography variant="cuerpo" component="p" sx={{ mt: 0.5 }}>
            {texto}
          </Typography>
        </Box>
        {children}
        {mensaje ? (
          <Box role="alert">
            <BloqueAviso>{mensaje}</BloqueAviso>
          </Box>
        ) : null}
        <Box
          sx={{
            display: "flex",
            flexWrap: "wrap",
            gap: 1.5,
            justifyContent: accionSecundaria ? "space-between" : "flex-end",
          }}
        >
          {accionSecundaria}
          {accion}
        </Box>
      </Box>
    </Tarjeta>
  );
}
