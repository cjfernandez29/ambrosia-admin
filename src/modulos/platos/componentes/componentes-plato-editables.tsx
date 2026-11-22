"use client";

import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";
import { Plus, Trash2 } from "lucide-react";
import {
  useFieldArray,
  type Control,
  type FieldErrors,
  type UseFormRegister,
} from "react-hook-form";
import { BotonSecundario, CampoTexto, Icono } from "@/shared/componentes";
import { colores, radios } from "@/styles";
import type { Componente } from "../dominio/plato";
import { MAXIMO_COMPONENTES } from "../dominio/plato";
import { COMPONENTE_NUEVO, type ValoresFormularioPlato } from "./esquema-formulario-plato";
import { textosPlatos } from "./platos.textos";

const textos = textosPlatos.formulario;

interface Props {
  control: Control<ValoresFormularioPlato>;
  register: UseFormRegister<ValoresFormularioPlato>;
  errores: FieldErrors<ValoresFormularioPlato>;
  calculados: readonly Componente[] | undefined;
}

const CAMPOS = [
  { nombre: "gramos", etiqueta: textos.gramos },
  { nombre: "kcalPor100g", etiqueta: textos.kcalPor100g },
  { nombre: "proteinaPor100g", etiqueta: textos.proteinaPor100g },
  { nombre: "carbohidratosPor100g", etiqueta: textos.carbohidratosPor100g },
  { nombre: "grasaPor100g", etiqueta: textos.grasaPor100g },
] as const;

export function ComponentesPlatoEditables({ control, register, errores, calculados }: Props) {
  const { fields, append, remove } = useFieldArray({ control, name: "componentes" });

  return (
    <Box component="fieldset" sx={{ border: 0, m: 0, p: 0, minWidth: 0 }}>
      <Typography variant="h3" component="legend" sx={{ mb: 0.5 }}>
        {textos.componentes}
      </Typography>
      <Typography variant="etiqueta" component="p" sx={{ mb: 1.5 }}>
        {textos.componentesAyuda}
      </Typography>
      <Box sx={{ display: "grid", gap: 1.5 }}>
        {fields.map((campo, indice) => {
          const error = errores.componentes?.[indice];
          const calculado = calculados?.[indice];
          return (
            <Box
              key={campo.id}
              sx={{
                border: `1px solid ${colores.borde}`,
                borderRadius: `${radios.tarjeta}px`,
                p: 1.5,
                display: "grid",
                gap: 1.25,
              }}
            >
              <Box sx={{ display: "flex", gap: 1, alignItems: "flex-start" }}>
                <CampoTexto
                  {...register(`componentes.${indice}.nombre`)}
                  label={textos.componente}
                  fullWidth
                  error={Boolean(error?.nombre)}
                  helperText={error?.nombre?.message}
                />
                <IconButton
                  aria-label={textos.quitarComponente(campo.nombre || String(indice + 1))}
                  disabled={fields.length === 1}
                  onClick={() => remove(indice)}
                  sx={{ width: 44, height: 44, mt: 0.25 }}
                >
                  <Icono icono={Trash2} />
                </IconButton>
              </Box>
              <Box
                sx={{
                  display: "grid",
                  gap: 1.25,
                  gridTemplateColumns: {
                    movil: "repeat(2, minmax(0, 1fr))",
                    tablet: "repeat(5, minmax(0, 1fr))",
                  },
                }}
              >
                {CAMPOS.map(({ nombre, etiqueta }) => (
                  <CampoTexto
                    key={nombre}
                    {...register(`componentes.${indice}.${nombre}`, { valueAsNumber: true })}
                    label={etiqueta}
                    type="number"
                    slotProps={{ htmlInput: { step: nombre === "gramos" ? 1 : "any", min: 0 } }}
                    error={Boolean(error?.[nombre])}
                    helperText={error?.[nombre]?.message}
                  />
                ))}
              </Box>
              <Typography variant="etiqueta" component="p" aria-live="polite">
                {calculado
                  ? `${textos.kcal}: ${calculado.kcal} · ${textos.proteina} ${calculado.proteinaG} g · ${textos.carbohidratos} ${calculado.carbohidratosG} g · ${textos.grasa} ${calculado.grasaG} g`
                  : null}
              </Typography>
            </Box>
          );
        })}
      </Box>
      {(errores.componentes?.root?.message ?? errores.componentes?.message) ? (
        <Typography role="alert" variant="etiqueta" sx={{ color: colores.textoAlerta, mt: 1 }}>
          {errores.componentes?.root?.message ?? errores.componentes?.message}
        </Typography>
      ) : null}
      <Box sx={{ mt: 1.5 }}>
        <BotonSecundario
          icono={Plus}
          deshabilitado={fields.length >= MAXIMO_COMPONENTES}
          onClick={() => append({ ...COMPONENTE_NUEVO })}
        >
          {textos.agregarComponente}
        </BotonSecundario>
      </Box>
    </Box>
  );
}
