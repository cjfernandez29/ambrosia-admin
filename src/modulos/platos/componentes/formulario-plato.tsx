"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Box from "@mui/material/Box";
import MenuItem from "@mui/material/MenuItem";
import Typography from "@mui/material/Typography";
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import {
  BloqueAviso,
  BotonPrincipal,
  BotonSecundario,
  CampoTexto,
  Confirmacion,
  Ventana,
} from "@/shared/componentes";
import { camposDeError, mensajeDeError } from "@/shared/infraestructura/mensaje-de-error";
import { colores, radios } from "@/styles";
import {
  SERVICIOS_PLATO,
  calcularKcalMacros,
  unidadDeCategoria,
  type PlatoCatalogo,
} from "../dominio/plato";
import {
  aDatosPlato,
  aMacros,
  aPorcionFija,
  aValoresFormulario,
  esquemaFormularioPlato,
  VALORES_PLATO_NUEVO,
  type ValoresFormularioPlato,
} from "./esquema-formulario-plato";
import { useCategoriasPlato } from "./hooks/use-categorias-plato";
import { useGuardarPlato } from "./hooks/use-guardar-plato";
import { useSiguienteCodigo } from "./hooks/use-siguiente-codigo";
import { TablaMacrosPlato } from "./tabla-macros-plato";
import { textosPlatos } from "./platos.textos";

const textos = textosPlatos.formulario;
const ID_FORMULARIO = "formulario-plato";
const DOS_COLUMNAS = { movil: "1fr", tablet: "1fr 1fr" };

export interface PropsFormularioPlato {
  plato: PlatoCatalogo | null;
  alCerrar: () => void;
}

export function FormularioPlato({ plato, alCerrar }: PropsFormularioPlato) {
  const guardar = useGuardarPlato(plato?.id ?? null);
  const categorias = useCategoriasPlato();
  const siguienteCodigo = useSiguienteCodigo(plato === null);
  const [pendiente, setPendiente] = useState<ValoresFormularioPlato | null>(null);
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<ValoresFormularioPlato>({
    resolver: zodResolver(esquemaFormularioPlato),
    defaultValues: plato ? aValoresFormulario(plato) : VALORES_PLATO_NUEVO,
  });

  const [proteina, carbohidratos, grasa, categoria, porcion] = useWatch({
    control,
    name: ["proteina", "carbohidratos", "grasa", "categoria", "porcion"],
  });
  const porcionFija = aPorcionFija(porcion);
  const totales = calcularKcalMacros(aMacros({ proteina, carbohidratos, grasa }));
  const unidad = unidadDeCategoria(categorias.data ?? [], categoria);
  const codigo = plato?.codigo ?? siguienteCodigo.data ?? "";
  const errorGuardar = guardar.error;
  const camposServidor = camposDeError(errorGuardar);
  const mensaje = mensajeDeError(errorGuardar, textos.errorGuardar);

  const preparar = handleSubmit((valores) => setPendiente(valores));

  function confirmar() {
    if (!pendiente) return;
    guardar.mutate(aDatosPlato(pendiente), {
      onSuccess: alCerrar,
      onSettled: () => setPendiente(null),
    });
  }

  return (
    <>
      <Ventana
        abierta
        alCerrar={alCerrar}
        titulo={plato ? textos.tituloEditar : textos.tituloCrear}
        forma="completa-en-movil"
        ancho={760}
        acciones={
          <>
            <BotonSecundario onClick={alCerrar}>{textos.cancelar}</BotonSecundario>
            <BotonPrincipal onClick={preparar} cargando={guardar.isPending}>
              {textos.guardar}
            </BotonPrincipal>
          </>
        }
      >
        <Box
          component="form"
          id={ID_FORMULARIO}
          noValidate
          onSubmit={preparar}
          sx={{ display: "grid", gap: 2.5 }}
        >
          <Box
            sx={{
              display: "grid",
              gap: 1.5,
              gridTemplateColumns: { movil: "1fr", tablet: "minmax(0, 1fr) minmax(0, 3fr)" },
            }}
          >
            <CampoTexto
              label={textos.codigo}
              value={codigo}
              slotProps={{
                htmlInput: { readOnly: true, "aria-readonly": true },
                input: { sx: { bgcolor: colores.suave } },
                inputLabel: { shrink: true },
              }}
            />
            <CampoTexto
              {...register("nombre")}
              label={textos.nombre}
              placeholder={textos.nombreMarcador}
              error={Boolean(errors.nombre) || Boolean(camposServidor.nombre)}
              helperText={errors.nombre?.message ?? camposServidor.nombre}
              slotProps={{ inputLabel: { shrink: true } }}
            />
          </Box>
          <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: DOS_COLUMNAS }}>
            <Controller
              control={control}
              name="servicio"
              render={({ field }) => (
                <CampoTexto
                  select
                  label={textos.servicio}
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  inputRef={field.ref}
                  error={Boolean(errors.servicio)}
                  helperText={errors.servicio?.message}
                >
                  {SERVICIOS_PLATO.map((servicio) => (
                    <MenuItem key={servicio} value={servicio}>
                      {textosPlatos.servicio[servicio]}
                    </MenuItem>
                  ))}
                </CampoTexto>
              )}
            />
            <Controller
              control={control}
              name="categoria"
              render={({ field }) => (
                <CampoTexto
                  select
                  label={textos.categoria}
                  value={categorias.data ? field.value : ""}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  inputRef={field.ref}
                  error={Boolean(errors.categoria) || Boolean(camposServidor.categoria)}
                  helperText={
                    errors.categoria?.message ??
                    camposServidor.categoria ??
                    (categorias.isError ? textos.errorCategorias : undefined)
                  }
                >
                  {(categorias.data ?? []).map((opcion) => (
                    <MenuItem key={opcion.id} value={opcion.id}>
                      {opcion.nombre}
                    </MenuItem>
                  ))}
                </CampoTexto>
              )}
            />
          </Box>
          <TablaMacrosPlato register={register} errores={errors} totales={totales} />
          <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: DOS_COLUMNAS }}>
            <CampoTexto
              {...register("precio")}
              label={textos.precio}
              placeholder="0.00"
              error={Boolean(errors.precio)}
              helperText={errors.precio?.message}
              slotProps={{ htmlInput: { inputMode: "decimal" }, inputLabel: { shrink: true } }}
            />
            <CampoTexto
              {...register("porcion")}
              label={textos.porcion}
              placeholder={textos.porcionMarcador(unidad)}
              error={Boolean(errors.porcion) || Boolean(camposServidor.porcionFija)}
              helperText={errors.porcion?.message ?? camposServidor.porcionFija}
              slotProps={{ htmlInput: { inputMode: "numeric" }, inputLabel: { shrink: true } }}
            />
          </Box>
          <Typography
            variant="etiqueta"
            component="p"
            aria-live="polite"
            sx={{ px: 1.5, py: 1, bgcolor: colores.suave, borderRadius: `${radios.campo}px` }}
          >
            {porcionFija === null
              ? textos.notaPrecio(unidad)
              : textos.notaPrecioPorcion(porcionFija, unidad)}
          </Typography>
          {errorGuardar ? (
            <Box role="alert">
              <BloqueAviso>{mensaje}</BloqueAviso>
            </Box>
          ) : null}
        </Box>
      </Ventana>
      <Confirmacion
        abierta={pendiente !== null}
        titulo={plato ? textos.confirmar.tituloEditar : textos.confirmar.tituloCrear}
        texto={textos.confirmar.texto(pendiente?.nombre ?? "")}
        confirmar={textos.confirmar.confirmar}
        cancelar={textos.confirmar.cancelar}
        alConfirmar={confirmar}
        alCancelar={() => setPendiente(null)}
        confirmando={guardar.isPending}
      />
    </>
  );
}
