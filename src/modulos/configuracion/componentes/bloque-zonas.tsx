"use client";

import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { BotonSecundario, CampoTexto, Interruptor } from "@/shared/componentes";
import { camposDeError } from "@/shared/infraestructura/mensaje-de-error";
import { centimosASoles, solesACentimos } from "@/shared/utils/currency";
import { MAXIMO_ZONAS, type Zona } from "../dominio/configuracion";
import { BotonAgregar } from "./boton-agregar";
import { BotonQuitar } from "./boton-quitar";
import { textosConfiguracion } from "./configuracion.textos";
import { numeroDeNueva, useFilasEditables } from "./hooks/use-filas-editables";
import { useGuardarZonas } from "./hooks/use-guardar-configuracion";
import { TarjetaBloque } from "./tarjeta-bloque";

const textos = textosConfiguracion.zonas;

interface FilaZona {
  id?: string | undefined;
  nombre: string;
  costo: string;
  activa: boolean;
}

export function BloqueZonas({ inicial }: { inicial: readonly Zona[] }) {
  const guardar = useGuardarZonas();
  const { filas, cambiar, agregar, quitar } = useFilasEditables<FilaZona>(
    inicial.map(({ id, nombre, costoCentimos, activa }) => ({
      id,
      nombre,
      costo: centimosASoles(costoCentimos),
      activa,
    })),
  );
  const errores = camposDeError(guardar.error);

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
      accionSecundaria={
        <BotonAgregar
          texto={textos.agregar}
          deshabilitado={filas.length >= MAXIMO_ZONAS}
          alAgregar={() => agregar({ nombre: "", costo: "", activa: true })}
        />
      }
      accion={
        <BotonSecundario cargando={guardar.isPending} onClick={enviar}>
          {textosConfiguracion.guardar}
        </BotonSecundario>
      }
    >
      <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0, display: "grid", gap: 1.5 }}>
        {filas.map((fila, indice) => {
          const esNueva = !fila.id;
          const numero = numeroDeNueva(filas, indice);
          const nombre = esNueva ? fila.nombre.trim() || textos.nueva(numero) : fila.nombre;
          const errorNombre = errores[`${indice}.nombre`];
          const errorCosto = errores[`${indice}.costoCentimos`];
          return (
            <Box
              component="li"
              key={fila.clave}
              sx={{ display: "flex", alignItems: "flex-start", gap: 1.5, flexWrap: "wrap" }}
            >
              {esNueva ? (
                <CampoTexto
                  label={textos.zona}
                  value={fila.nombre}
                  onChange={(evento) => cambiar(fila.clave, { nombre: evento.target.value })}
                  error={Boolean(errorNombre)}
                  helperText={errorNombre}
                  slotProps={{ htmlInput: { "aria-label": textos.nombreDeNueva(numero) } }}
                  sx={{ flex: 1, minWidth: 140 }}
                />
              ) : (
                <Typography
                  variant="textoTabla"
                  component="span"
                  sx={{ flex: 1, minWidth: 140, pt: 1.5 }}
                >
                  {fila.nombre}
                </Typography>
              )}
              <CampoTexto
                label={textos.costoDe(nombre)}
                value={fila.costo}
                onChange={(evento) => cambiar(fila.clave, { costo: evento.target.value })}
                error={Boolean(errorCosto)}
                helperText={errorCosto}
                slotProps={{ htmlInput: { inputMode: "decimal" } }}
                sx={{ width: 130 }}
              />
              <Box sx={{ display: "flex", alignItems: "center", gap: 0.5, pt: 0.5 }}>
                <Interruptor
                  activo={fila.activa}
                  nombre={nombre}
                  onCambiar={(activa) => cambiar(fila.clave, { activa })}
                />
                <BotonQuitar
                  etiqueta={textos.quitar(nombre)}
                  deshabilitado={filas.length <= 1}
                  alQuitar={() => quitar(fila.clave)}
                />
              </Box>
            </Box>
          );
        })}
      </Box>
    </TarjetaBloque>
  );
}
