"use client";

import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { BotonSecundario, CampoTexto, Interruptor } from "@/shared/componentes";
import { camposDeError } from "@/shared/infraestructura/mensaje-de-error";
import {
  MAXIMO_METODOS_PAGO,
  type MetodoPago,
  type MetodoPagoEditable,
} from "../dominio/configuracion";
import { BotonAgregar } from "./boton-agregar";
import { BotonQuitar } from "./boton-quitar";
import { textosConfiguracion } from "./configuracion.textos";
import { numeroDeNueva, useFilasEditables } from "./hooks/use-filas-editables";
import { useGuardarMetodosPago } from "./hooks/use-guardar-configuracion";
import { TarjetaBloque } from "./tarjeta-bloque";

const textos = textosConfiguracion.metodosPago;

export function BloqueMetodosPago({ inicial }: { inicial: readonly MetodoPago[] }) {
  const guardar = useGuardarMetodosPago();
  const { filas, cambiar, agregar, quitar } = useFilasEditables<MetodoPagoEditable>(inicial);
  const errores = camposDeError(guardar.error);

  return (
    <TarjetaBloque
      titulo={textos.titulo}
      texto={textos.texto}
      error={guardar.error}
      accionSecundaria={
        <BotonAgregar
          texto={textos.agregar}
          deshabilitado={filas.length >= MAXIMO_METODOS_PAGO}
          alAgregar={() => agregar({ nombre: "", nota: "", activo: true })}
        />
      }
      accion={
        <BotonSecundario cargando={guardar.isPending} onClick={() => guardar.mutate(filas)}>
          {textosConfiguracion.guardar}
        </BotonSecundario>
      }
    >
      <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0, display: "grid", gap: 1.5 }}>
        {filas.map((metodo, indice) => {
          const esNuevo = !metodo.id;
          const numero = numeroDeNueva(filas, indice);
          const nombre = esNuevo ? metodo.nombre.trim() || textos.nuevo(numero) : metodo.nombre;
          const errorNombre = errores[`${indice}.nombre`];
          const errorNota = errores[`${indice}.nota`];
          return (
            <Box
              component="li"
              key={metodo.clave}
              sx={{ display: "flex", alignItems: esNuevo ? "flex-start" : "center", gap: 1.5 }}
            >
              {esNuevo ? (
                <Box
                  sx={{
                    flex: 1,
                    minWidth: 0,
                    display: "grid",
                    gap: 1.5,
                    gridTemplateColumns: {
                      movil: "1fr",
                      tablet: "minmax(0, 1fr) minmax(0, 1.6fr)",
                    },
                  }}
                >
                  <CampoTexto
                    label={textos.nombreDeNuevo(numero)}
                    value={metodo.nombre}
                    onChange={(evento) => cambiar(metodo.clave, { nombre: evento.target.value })}
                    error={Boolean(errorNombre)}
                    helperText={errorNombre}
                    fullWidth
                  />
                  <CampoTexto
                    label={textos.notaDeNuevo(numero)}
                    value={metodo.nota}
                    onChange={(evento) => cambiar(metodo.clave, { nota: evento.target.value })}
                    error={Boolean(errorNota)}
                    helperText={errorNota}
                    fullWidth
                  />
                </Box>
              ) : (
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography variant="textoTabla" component="p">
                    {metodo.nombre}
                  </Typography>
                  <Typography variant="etiqueta" component="p">
                    {metodo.nota}
                  </Typography>
                </Box>
              )}
              <Box sx={{ display: "flex", alignItems: "center", gap: 0.5, pt: esNuevo ? 0.5 : 0 }}>
                <Interruptor
                  activo={metodo.activo}
                  nombre={nombre}
                  onCambiar={(activo) => cambiar(metodo.clave, { activo })}
                />
                <BotonQuitar
                  etiqueta={textos.quitar(nombre)}
                  deshabilitado={filas.length <= 1}
                  alQuitar={() => quitar(metodo.clave)}
                />
              </Box>
            </Box>
          );
        })}
      </Box>
    </TarjetaBloque>
  );
}
