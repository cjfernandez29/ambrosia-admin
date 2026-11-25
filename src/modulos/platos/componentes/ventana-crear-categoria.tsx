"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Box from "@mui/material/Box";
import MenuItem from "@mui/material/MenuItem";
import Typography from "@mui/material/Typography";
import { Controller, useForm } from "react-hook-form";
import {
  BloqueAviso,
  BotonPrincipal,
  BotonSecundario,
  CampoTexto,
  Ventana,
} from "@/shared/componentes";
import { camposDeError, mensajeDeError } from "@/shared/infraestructura/mensaje-de-error";
import {
  UNIDADES_PLATO,
  esquemaDatosCategoria,
  type CategoriaPlato,
  type DatosCategoria,
} from "../dominio/plato";
import { useCrearCategoriaPlato, useEditarCategoriaPlato } from "./hooks/use-categorias-plato";
import { textosPlatos } from "./platos.textos";

const textos = textosPlatos.categoriaNueva;
const ID_FORMULARIO = "formulario-categoria";

export interface PropsVentanaCrearCategoria {
  abierta: boolean;
  alCerrar: () => void;
  alCrear?: (categoria: CategoriaPlato) => void;
  categoria?: CategoriaPlato | null;
  unidadBloqueada?: boolean;
}

export function VentanaCrearCategoria({
  abierta,
  alCerrar,
  alCrear,
  categoria = null,
  unidadBloqueada = false,
}: PropsVentanaCrearCategoria) {
  const crear = useCrearCategoriaPlato();
  const editar = useEditarCategoriaPlato(categoria?.id ?? "");
  const mutacion = categoria ? editar : crear;
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<DatosCategoria>({
    resolver: zodResolver(esquemaDatosCategoria),
    defaultValues: categoria
      ? { nombre: categoria.nombre, unidad: categoria.unidad }
      : { nombre: "", unidad: "g" },
  });
  const camposServidor = camposDeError(mutacion.error);

  function cerrar() {
    reset();
    crear.reset();
    editar.reset();
    alCerrar();
  }

  const enviar = handleSubmit((datos) =>
    mutacion.mutate(datos, {
      onSuccess: (guardada) => {
        alCrear?.(guardada);
        cerrar();
      },
    }),
  );

  return (
    <Ventana
      abierta={abierta}
      alCerrar={cerrar}
      titulo={categoria ? textos.tituloEditar : textos.titulo}
      ancho={480}
      acciones={
        <>
          <BotonSecundario onClick={cerrar}>{textos.cancelar}</BotonSecundario>
          <BotonPrincipal onClick={enviar} cargando={mutacion.isPending}>
            {categoria ? textos.guardar : textos.crear}
          </BotonPrincipal>
        </>
      }
    >
      <Box
        component="form"
        id={ID_FORMULARIO}
        noValidate
        onSubmit={enviar}
        sx={{ display: "grid", gap: 2 }}
      >
        <Typography variant="cuerpo" component="p">
          {categoria ? textos.descripcionEditar : textos.descripcion}
        </Typography>
        <CampoTexto
          {...register("nombre")}
          label={textos.nombre}
          placeholder={textos.nombreMarcador}
          error={Boolean(errors.nombre) || Boolean(camposServidor.nombre)}
          helperText={errors.nombre?.message ?? camposServidor.nombre}
          slotProps={{ inputLabel: { shrink: true } }}
        />
        <Controller
          control={control}
          name="unidad"
          render={({ field }) => (
            <CampoTexto
              select
              label={textos.unidad}
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              inputRef={field.ref}
              disabled={unidadBloqueada}
              error={Boolean(errors.unidad) || Boolean(camposServidor.unidad)}
              helperText={
                errors.unidad?.message ??
                camposServidor.unidad ??
                (unidadBloqueada ? textos.unidadBloqueada : undefined)
              }
            >
              {UNIDADES_PLATO.map((unidad) => (
                <MenuItem key={unidad} value={unidad}>
                  {textos.unidades[unidad]}
                </MenuItem>
              ))}
            </CampoTexto>
          )}
        />
        {mutacion.error && !camposServidor.nombre && !camposServidor.unidad ? (
          <Box role="alert">
            <BloqueAviso>
              {mensajeDeError(mutacion.error, categoria ? textos.errorEditar : textos.error)}
            </BloqueAviso>
          </Box>
        ) : null}
      </Box>
    </Ventana>
  );
}
