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
  GrupoChips,
  Ventana,
} from "@/shared/componentes";
import { camposDeError, mensajeDeError } from "@/shared/infraestructura/mensaje-de-error";
import {
  ALERGENOS_COMUNES,
  CATEGORIAS_PLATO,
  KCAL_CLIENTE_REFERENCIA,
  type PlatoCatalogo,
} from "../dominio/plato";
import { ComponentesPlatoEditables } from "./componentes-plato-editables";
import {
  aDatosPlato,
  aValoresFormulario,
  esquemaFormularioPlato,
  VALORES_PLATO_NUEVO,
  type ValoresFormularioPlato,
} from "./esquema-formulario-plato";
import { useGuardarPlato } from "./hooks/use-guardar-plato";
import { usePreviaPlato } from "./hooks/use-previa-plato";
import { IntercambiosPlatoEditables } from "./intercambios-plato-editables";
import { PreviaPorcion } from "./previa-porcion";
import { textosPlatos } from "./platos.textos";

const textos = textosPlatos.formulario;
const ID_FORMULARIO = "formulario-plato";

export interface PropsFormularioPlato {
  plato: PlatoCatalogo | null;
  alCerrar: () => void;
}

export function FormularioPlato({ plato, alCerrar }: PropsFormularioPlato) {
  const guardar = useGuardarPlato(plato?.id ?? null);
  const [pendiente, setPendiente] = useState<ValoresFormularioPlato | null>(null);
  const [kcalCliente, setKcalCliente] = useState(KCAL_CLIENTE_REFERENCIA);
  const [kcalBebida, setKcalBebida] = useState(0);
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<ValoresFormularioPlato>({
    resolver: zodResolver(esquemaFormularioPlato),
    defaultValues: plato ? aValoresFormulario(plato) : VALORES_PLATO_NUEVO,
  });

  const componentes = useWatch({ control, name: "componentes" });
  const previa = usePreviaPlato({ kcalCliente, kcalBebida, componentes });
  const errorGuardar = guardar.error;
  const camposServidor = camposDeError(errorGuardar);
  const mensaje = mensajeDeError(errorGuardar, textos.errorGuardar);
  const totales = previa.data?.totales ?? plato?.totales;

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
        ancho={880}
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
              gridTemplateColumns: { movil: "1fr", tablet: "2fr 1fr 1fr" },
            }}
          >
            <CampoTexto
              {...register("nombre")}
              label={textos.nombre}
              error={Boolean(errors.nombre) || Boolean(camposServidor.nombre)}
              helperText={errors.nombre?.message ?? camposServidor.nombre}
            />
            <Controller
              control={control}
              name="categoria"
              render={({ field }) => (
                <CampoTexto
                  select
                  label={textos.categoria}
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  inputRef={field.ref}
                  error={Boolean(errors.categoria)}
                  helperText={errors.categoria?.message}
                >
                  {CATEGORIAS_PLATO.map((categoria) => (
                    <MenuItem key={categoria} value={categoria}>
                      {textosPlatos.categoriaUna[categoria]}
                    </MenuItem>
                  ))}
                </CampoTexto>
              )}
            />
            <CampoTexto
              {...register("precio")}
              label={textos.precio}
              slotProps={{ htmlInput: { inputMode: "decimal" } }}
              error={Boolean(errors.precio)}
              helperText={errors.precio?.message}
            />
          </Box>
          <CampoTexto
            {...register("ingredientes")}
            label={textos.ingredientes}
            fullWidth
            error={Boolean(errors.ingredientes)}
            helperText={errors.ingredientes?.message}
          />
          <Controller
            control={control}
            name="alergenos"
            render={({ field }) => (
              <Box>
                <Typography variant="h3" component="p" sx={{ mb: 1 }}>
                  {textos.alergenos}
                </Typography>
                <GrupoChips
                  multiple
                  etiqueta={textos.alergenos}
                  opciones={ALERGENOS_COMUNES.map((alergeno) => ({
                    valor: alergeno,
                    etiqueta: alergeno,
                  }))}
                  valores={field.value}
                  onCambiar={field.onChange}
                />
              </Box>
            )}
          />
          <ComponentesPlatoEditables
            control={control}
            register={register}
            errores={errors}
            calculados={previa.data?.componentes}
          />
          {totales ? (
            <Typography variant="cuerpo" component="p" aria-live="polite" sx={{ fontWeight: 800 }}>
              {`${textos.total} · ${textos.resumen(
                totales.kcal,
                totales.proteinaG,
                totales.carbohidratosG,
                totales.grasaG,
              )}`}
            </Typography>
          ) : null}
          <IntercambiosPlatoEditables control={control} register={register} errores={errors} />
          <PreviaPorcion
            kcalCliente={kcalCliente}
            kcalBebida={kcalBebida}
            alCambiarKcalCliente={setKcalCliente}
            alCambiarKcalBebida={setKcalBebida}
            previa={previa.data}
            cargando={previa.isFetching}
            error={previa.isError}
            completa={esquemaCompleto(componentes)}
          />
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

function esquemaCompleto(componentes: ValoresFormularioPlato["componentes"]): boolean {
  return (
    componentes.length > 0 &&
    componentes.every(
      (componente) =>
        componente.nombre.trim().length >= 2 &&
        Number.isFinite(componente.gramos) &&
        Number.isFinite(componente.kcalPor100g) &&
        Number.isFinite(componente.proteinaPor100g) &&
        Number.isFinite(componente.carbohidratosPor100g) &&
        Number.isFinite(componente.grasaPor100g),
    )
  );
}
