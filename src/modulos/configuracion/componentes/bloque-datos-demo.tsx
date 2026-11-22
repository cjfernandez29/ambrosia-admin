"use client";

import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { RotateCcw } from "lucide-react";
import { useState } from "react";
import { BotonSecundario, Confirmacion, Tarjeta } from "@/shared/componentes";
import { textosConfiguracion } from "./configuracion.textos";
import { useReiniciarDatos } from "./hooks/use-reiniciar-datos";

const textos = textosConfiguracion.datosDemo;

export function BloqueDatosDemo() {
  const reiniciar = useReiniciarDatos();
  const [confirmando, setConfirmando] = useState(false);

  return (
    <Tarjeta component="section" variante="suave">
      <Box role="group" aria-labelledby="titulo-datos-demo" sx={{ display: "grid", gap: 1.5 }}>
        <Box>
          <Typography id="titulo-datos-demo" variant="h2" component="h2">
            {textos.titulo}
          </Typography>
          <Typography variant="cuerpo" component="p" sx={{ mt: 0.5 }}>
            {textos.texto}
          </Typography>
        </Box>
        <Box>
          <BotonSecundario icono={RotateCcw} onClick={() => setConfirmando(true)}>
            {textos.boton}
          </BotonSecundario>
        </Box>
      </Box>
      <Confirmacion
        abierta={confirmando}
        titulo={textos.confirmacion.titulo}
        texto={textos.confirmacion.texto}
        confirmar={textos.confirmacion.confirmar}
        cancelar={textos.confirmacion.cancelar}
        confirmando={reiniciar.isPending}
        alCancelar={() => setConfirmando(false)}
        alConfirmar={() => reiniciar.mutate(undefined, { onSettled: () => setConfirmando(false) })}
      />
    </Tarjeta>
  );
}
