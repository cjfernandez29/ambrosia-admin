"use client";

import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import MenuItem from "@mui/material/MenuItem";
import Typography from "@mui/material/Typography";
import { Plus, Trash2 } from "lucide-react";
import {
  Controller,
  useFieldArray,
  useWatch,
  type Control,
  type FieldErrors,
  type UseFormRegister,
} from "react-hook-form";
import { BotonSecundario, CampoTexto, Icono } from "@/shared/componentes";
import { MAXIMO_INTERCAMBIOS } from "../dominio/plato";
import type { ValoresFormularioPlato } from "./esquema-formulario-plato";
import { textosPlatos } from "./platos.textos";

const textos = textosPlatos.formulario;

interface Props {
  control: Control<ValoresFormularioPlato>;
  register: UseFormRegister<ValoresFormularioPlato>;
  errores: FieldErrors<ValoresFormularioPlato>;
}

export function IntercambiosPlatoEditables({ control, register, errores }: Props) {
  const { fields, append, remove } = useFieldArray({ control, name: "intercambios" });
  const componentes = useWatch({ control, name: "componentes" });
  const nombres = componentes.map(({ nombre }) => nombre).filter((nombre) => nombre.trim() !== "");

  return (
    <Box component="fieldset" sx={{ border: 0, m: 0, p: 0, minWidth: 0 }}>
      <Typography variant="h3" component="legend" sx={{ mb: 0.5 }}>
        {textos.intercambios}
      </Typography>
      <Typography variant="etiqueta" component="p" sx={{ mb: 1.5 }}>
        {textos.intercambiosAyuda}
      </Typography>
      <Box sx={{ display: "grid", gap: 1.25 }}>
        {fields.map((campo, indice) => {
          const error = errores.intercambios?.[indice];
          return (
            <Box key={campo.id} sx={{ display: "flex", gap: 1, alignItems: "flex-start" }}>
              <Controller
                control={control}
                name={`intercambios.${indice}.de`}
                render={({ field }) => (
                  <CampoTexto
                    select
                    label={textos.intercambioDe}
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    inputRef={field.ref}
                    fullWidth
                    error={Boolean(error?.de)}
                    helperText={error?.de?.message}
                  >
                    {nombres.map((nombre) => (
                      <MenuItem key={nombre} value={nombre}>
                        {nombre}
                      </MenuItem>
                    ))}
                  </CampoTexto>
                )}
              />
              <CampoTexto
                {...register(`intercambios.${indice}.a`)}
                label={textos.intercambioA}
                fullWidth
                error={Boolean(error?.a)}
                helperText={error?.a?.message}
              />
              <IconButton
                aria-label={textos.quitarIntercambio}
                onClick={() => remove(indice)}
                sx={{ width: 44, height: 44, mt: 0.25 }}
              >
                <Icono icono={Trash2} />
              </IconButton>
            </Box>
          );
        })}
      </Box>
      <Box sx={{ mt: 1.5 }}>
        <BotonSecundario
          icono={Plus}
          deshabilitado={fields.length >= MAXIMO_INTERCAMBIOS || nombres.length === 0}
          onClick={() => append({ de: nombres[0] ?? "", a: "" })}
        >
          {textos.agregarIntercambio}
        </BotonSecundario>
      </Box>
    </Box>
  );
}
