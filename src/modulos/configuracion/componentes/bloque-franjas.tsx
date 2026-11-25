"use client";

import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { BotonSecundario, CampoTexto, Interruptor } from "@/shared/componentes";
import { camposDeError } from "@/shared/infraestructura/mensaje-de-error";
import { formatearRangoHoras } from "@/shared/utils/dates";
import {
  horarioDeFranjaNueva,
  MAXIMO_FRANJAS,
  type Franja,
  type FranjaEditable,
} from "../dominio/configuracion";
import { BotonAgregar } from "./boton-agregar";
import { BotonQuitar } from "./boton-quitar";
import { textosConfiguracion } from "./configuracion.textos";
import { numeroDeNueva, useFilasEditables } from "./hooks/use-filas-editables";
import { useGuardarFranjas } from "./hooks/use-guardar-configuracion";
import { TarjetaBloque } from "./tarjeta-bloque";

const textos = textosConfiguracion.franjas;

export function BloqueFranjas({ inicial }: { inicial: readonly Franja[] }) {
  const guardar = useGuardarFranjas();
  const { filas, cambiar, agregar, quitar } = useFilasEditables<FranjaEditable>(inicial);
  const errores = camposDeError(guardar.error);

  return (
    <TarjetaBloque
      titulo={textos.titulo}
      texto={textos.texto}
      error={guardar.error}
      accionSecundaria={
        <BotonAgregar
          texto={textos.agregar}
          deshabilitado={filas.length >= MAXIMO_FRANJAS}
          alAgregar={() => agregar({ ...horarioDeFranjaNueva(filas), activa: true })}
        />
      }
      accion={
        <BotonSecundario cargando={guardar.isPending} onClick={() => guardar.mutate(filas)}>
          {textosConfiguracion.guardar}
        </BotonSecundario>
      }
    >
      <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0, display: "grid", gap: 1 }}>
        {filas.map((franja, indice) => {
          const esNueva = !franja.id;
          const numero = numeroDeNueva(filas, indice);
          const nombre = esNueva
            ? textos.nueva(numero)
            : formatearRangoHoras(franja.inicio, franja.fin);
          const errorInicio = errores[`${indice}.inicio`];
          const errorFin = errores[`${indice}.fin`];
          return (
            <Box
              component="li"
              key={franja.clave}
              sx={{ display: "flex", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}
            >
              {esNueva ? (
                <Box sx={{ flex: 1, display: "flex", gap: 1.5, minWidth: 220 }}>
                  <CampoTexto
                    label={textos.inicio}
                    type="time"
                    value={franja.inicio}
                    onChange={(evento) => cambiar(franja.clave, { inicio: evento.target.value })}
                    error={Boolean(errorInicio)}
                    helperText={errorInicio}
                    slotProps={{
                      inputLabel: { shrink: true },
                      htmlInput: { "aria-label": textos.inicioDeNueva(numero) },
                    }}
                    sx={{ flex: 1, minWidth: 0 }}
                  />
                  <CampoTexto
                    label={textos.fin}
                    type="time"
                    value={franja.fin}
                    onChange={(evento) => cambiar(franja.clave, { fin: evento.target.value })}
                    error={Boolean(errorFin)}
                    helperText={errorFin}
                    slotProps={{
                      inputLabel: { shrink: true },
                      htmlInput: { "aria-label": textos.finDeNueva(numero) },
                    }}
                    sx={{ flex: 1, minWidth: 0 }}
                  />
                </Box>
              ) : (
                <Typography variant="textoTabla" component="span" sx={{ flex: 1 }}>
                  {nombre}
                </Typography>
              )}
              <Box sx={{ display: "flex", alignItems: "center", gap: 1, ml: "auto" }}>
                <Typography variant="etiqueta" component="span">
                  {franja.activa ? textos.activa : textos.inactiva}
                </Typography>
                <Interruptor
                  activo={franja.activa}
                  nombre={nombre}
                  onCambiar={(activa) => cambiar(franja.clave, { activa })}
                />
                <BotonQuitar
                  etiqueta={textos.quitar(nombre)}
                  deshabilitado={filas.length <= 1}
                  alQuitar={() => quitar(franja.clave)}
                />
              </Box>
            </Box>
          );
        })}
      </Box>
    </TarjetaBloque>
  );
}
