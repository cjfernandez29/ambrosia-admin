"use client";

import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { useState } from "react";
import { BotonSecundario, Interruptor } from "@/shared/componentes";
import type { MetodoPago } from "../dominio/configuracion";
import { textosConfiguracion } from "./configuracion.textos";
import { useGuardarMetodosPago } from "./hooks/use-guardar-configuracion";
import { TarjetaBloque } from "./tarjeta-bloque";

const textos = textosConfiguracion.metodosPago;

export function BloqueMetodosPago({ inicial }: { inicial: readonly MetodoPago[] }) {
  const guardar = useGuardarMetodosPago();
  const [metodos, setMetodos] = useState<MetodoPago[]>(() =>
    inicial.map((metodo) => ({ ...metodo })),
  );

  function alternar(id: MetodoPago["id"], activo: boolean) {
    setMetodos((actuales) =>
      actuales.map((metodo) => (metodo.id === id ? { ...metodo, activo } : metodo)),
    );
  }

  return (
    <TarjetaBloque
      titulo={textos.titulo}
      texto={textos.texto}
      error={guardar.error}
      accion={
        <BotonSecundario cargando={guardar.isPending} onClick={() => guardar.mutate(metodos)}>
          {textosConfiguracion.guardar}
        </BotonSecundario>
      }
    >
      <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0, display: "grid", gap: 1 }}>
        {metodos.map((metodo) => (
          <Box
            component="li"
            key={metodo.id}
            sx={{ display: "flex", alignItems: "center", gap: 1.5 }}
          >
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography variant="textoTabla" component="p">
                {metodo.nombre}
              </Typography>
              <Typography variant="etiqueta" component="p">
                {metodo.nota}
              </Typography>
            </Box>
            <Interruptor
              activo={metodo.activo}
              nombre={metodo.nombre}
              onCambiar={(activo) => alternar(metodo.id, activo)}
            />
          </Box>
        ))}
      </Box>
    </TarjetaBloque>
  );
}
