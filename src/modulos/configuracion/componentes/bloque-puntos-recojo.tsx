"use client";

import Box from "@mui/material/Box";
import MenuItem from "@mui/material/MenuItem";
import { BotonSecundario, CampoTexto } from "@/shared/componentes";
import { camposDeError } from "@/shared/infraestructura/mensaje-de-error";
import {
  ESTADOS_PUNTO_RECOJO,
  MAXIMO_PUNTOS_RECOJO,
  type EstadoPuntoRecojo,
  type PuntoRecojo,
  type PuntoRecojoEditable,
} from "../dominio/configuracion";
import { BotonAgregar } from "./boton-agregar";
import { BotonQuitar } from "./boton-quitar";
import { textosConfiguracion } from "./configuracion.textos";
import { useFilasEditables } from "./hooks/use-filas-editables";
import { useGuardarPuntosRecojo } from "./hooks/use-guardar-configuracion";
import { TarjetaBloque } from "./tarjeta-bloque";

const textos = textosConfiguracion.puntosRecojo;

const nombreDeEstado: Record<EstadoPuntoRecojo, string> = {
  activo: textos.activo,
  proximamente: textos.proximamente,
};

export function BloquePuntosRecojo({ inicial }: { inicial: readonly PuntoRecojo[] }) {
  const guardar = useGuardarPuntosRecojo();
  const { filas, cambiar, agregar, quitar } = useFilasEditables<PuntoRecojoEditable>(inicial);
  const errores = camposDeError(guardar.error);

  return (
    <TarjetaBloque
      titulo={textos.titulo}
      texto={textos.texto}
      error={guardar.error}
      accionSecundaria={
        <BotonAgregar
          texto={textos.agregar}
          deshabilitado={filas.length >= MAXIMO_PUNTOS_RECOJO}
          alAgregar={() => agregar({ nombre: "", direccion: "", estado: "activo" })}
        />
      }
      accion={
        <BotonSecundario cargando={guardar.isPending} onClick={() => guardar.mutate(filas)}>
          {textosConfiguracion.guardar}
        </BotonSecundario>
      }
    >
      <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0, display: "grid", gap: 2 }}>
        {filas.map((punto, indice) => {
          const numero = indice + 1;
          const errorNombre = errores[`${indice}.nombre`];
          const errorDireccion = errores[`${indice}.direccion`];
          return (
            <Box
              component="li"
              key={punto.clave}
              sx={{
                display: "grid",
                gap: 1.5,
                gridTemplateColumns: {
                  movil: "minmax(0, 1fr) auto",
                  tablet: "minmax(0, 1fr) minmax(0, 1.4fr) 150px auto",
                },
                alignItems: "start",
              }}
            >
              <CampoTexto
                label={textos.nombreDe(numero)}
                value={punto.nombre}
                onChange={(evento) => cambiar(punto.clave, { nombre: evento.target.value })}
                error={Boolean(errorNombre)}
                helperText={errorNombre}
                fullWidth
              />
              <CampoTexto
                label={textos.direccionDe(numero)}
                value={punto.direccion}
                onChange={(evento) => cambiar(punto.clave, { direccion: evento.target.value })}
                error={Boolean(errorDireccion)}
                helperText={errorDireccion}
                fullWidth
                sx={{
                  gridRow: { movil: 2, tablet: "auto" },
                  gridColumn: { movil: "1 / 2", tablet: "auto" },
                }}
              />
              <CampoTexto
                select
                label={textos.estadoDe(numero)}
                value={punto.estado}
                onChange={(evento) =>
                  cambiar(punto.clave, { estado: evento.target.value as EstadoPuntoRecojo })
                }
                fullWidth
                sx={{
                  gridRow: { movil: 3, tablet: "auto" },
                  gridColumn: { movil: "1 / 2", tablet: "auto" },
                }}
              >
                {ESTADOS_PUNTO_RECOJO.map((estado) => (
                  <MenuItem key={estado} value={estado}>
                    {nombreDeEstado[estado]}
                  </MenuItem>
                ))}
              </CampoTexto>
              <Box
                sx={{
                  pt: 0.5,
                  gridRow: { movil: 1, tablet: "auto" },
                  gridColumn: { movil: 2, tablet: "auto" },
                }}
              >
                <BotonQuitar
                  etiqueta={textos.quitar(numero)}
                  deshabilitado={filas.length <= 1}
                  alQuitar={() => quitar(punto.clave)}
                />
              </Box>
            </Box>
          );
        })}
      </Box>
    </TarjetaBloque>
  );
}
