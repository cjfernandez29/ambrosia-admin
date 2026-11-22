"use client";

import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { useState } from "react";
import { BotonSecundario, Interruptor } from "@/shared/componentes";
import { formatearRangoHoras } from "@/shared/utils/dates";
import type { Franja } from "../dominio/configuracion";
import { textosConfiguracion } from "./configuracion.textos";
import { useGuardarFranjas } from "./hooks/use-guardar-configuracion";
import { TarjetaBloque } from "./tarjeta-bloque";

const textos = textosConfiguracion.franjas;

export function BloqueFranjas({ inicial }: { inicial: readonly Franja[] }) {
  const guardar = useGuardarFranjas();
  const [franjas, setFranjas] = useState<Franja[]>(() => inicial.map((franja) => ({ ...franja })));

  function alternar(id: string, activa: boolean) {
    setFranjas((actuales) =>
      actuales.map((franja) => (franja.id === id ? { ...franja, activa } : franja)),
    );
  }

  return (
    <TarjetaBloque
      titulo={textos.titulo}
      texto={textos.texto}
      error={guardar.error}
      accion={
        <BotonSecundario cargando={guardar.isPending} onClick={() => guardar.mutate(franjas)}>
          {textosConfiguracion.guardar}
        </BotonSecundario>
      }
    >
      <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0 }}>
        {franjas.map((franja) => {
          const nombre = formatearRangoHoras(franja.inicio, franja.fin);
          return (
            <Box
              component="li"
              key={franja.id}
              sx={{ display: "flex", alignItems: "center", gap: 1.5, py: 0.5 }}
            >
              <Typography variant="textoTabla" component="span" sx={{ flex: 1 }}>
                {nombre}
              </Typography>
              <Typography variant="etiqueta" component="span">
                {franja.activa ? textos.activa : textos.inactiva}
              </Typography>
              <Interruptor
                activo={franja.activa}
                nombre={nombre}
                onCambiar={(activa) => alternar(franja.id, activa)}
              />
            </Box>
          );
        })}
      </Box>
    </TarjetaBloque>
  );
}
