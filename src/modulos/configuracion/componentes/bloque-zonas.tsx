"use client";

import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { useState } from "react";
import { BotonSecundario, CampoTexto, Interruptor } from "@/shared/componentes";
import { camposDeError } from "@/shared/infraestructura/mensaje-de-error";
import { centimosASoles, solesACentimos } from "@/shared/utils/currency";
import type { Zona } from "../dominio/configuracion";
import { textosConfiguracion } from "./configuracion.textos";
import { useGuardarZonas } from "./hooks/use-guardar-configuracion";
import { TarjetaBloque } from "./tarjeta-bloque";

const textos = textosConfiguracion.zonas;

interface FilaZona {
  id: string;
  nombre: string;
  costo: string;
  activa: boolean;
}

export function BloqueZonas({ inicial }: { inicial: readonly Zona[] }) {
  const guardar = useGuardarZonas();
  const [filas, setFilas] = useState<FilaZona[]>(() =>
    inicial.map(({ id, nombre, costoCentimos, activa }) => ({
      id,
      nombre,
      costo: centimosASoles(costoCentimos),
      activa,
    })),
  );
  const errores = camposDeError(guardar.error);

  function cambiar(id: string, cambio: Partial<FilaZona>) {
    setFilas((actuales) =>
      actuales.map((fila) => (fila.id === id ? { ...fila, ...cambio } : fila)),
    );
  }

  function enviar() {
    guardar.mutate(
      filas.map(({ id, nombre, costo, activa }) => ({
        id,
        nombre,
        costoCentimos: solesACentimos(costo),
        activa,
      })),
    );
  }

  return (
    <TarjetaBloque
      titulo={textos.titulo}
      texto={textos.texto}
      error={guardar.error}
      accion={
        <BotonSecundario cargando={guardar.isPending} onClick={enviar}>
          {textosConfiguracion.guardar}
        </BotonSecundario>
      }
    >
      <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0, display: "grid", gap: 1.5 }}>
        {filas.map((fila, indice) => (
          <Box
            component="li"
            key={fila.id}
            sx={{ display: "flex", alignItems: "flex-start", gap: 1.5, flexWrap: "wrap" }}
          >
            <Typography
              variant="textoTabla"
              component="span"
              sx={{ flex: 1, minWidth: 140, pt: 1.5 }}
            >
              {fila.nombre}
            </Typography>
            <CampoTexto
              label={textos.costoDe(fila.nombre)}
              value={fila.costo}
              onChange={(evento) => cambiar(fila.id, { costo: evento.target.value })}
              error={Boolean(errores[`${indice}.costoCentimos`])}
              helperText={errores[`${indice}.costoCentimos`]}
              slotProps={{ htmlInput: { inputMode: "decimal" } }}
              sx={{ width: 130 }}
            />
            <Box sx={{ pt: 0.5 }}>
              <Interruptor
                activo={fila.activa}
                nombre={fila.nombre}
                onCambiar={(activa) => cambiar(fila.id, { activa })}
              />
            </Box>
          </Box>
        ))}
      </Box>
    </TarjetaBloque>
  );
}
