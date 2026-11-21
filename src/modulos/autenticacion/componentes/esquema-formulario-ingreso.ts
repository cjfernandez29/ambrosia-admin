import { z } from "zod";
import {
  LONGITUD_MAXIMA_CONTRASENA,
  LONGITUD_MAXIMA_CORREO,
} from "../dominio/credenciales-ingreso";
import { textosAutenticacion } from "./autenticacion.textos";

const errores = textosAutenticacion.formulario.errores;

export const esquemaFormularioIngreso = z.object({
  correo: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, errores.correoObligatorio)
    .max(LONGITUD_MAXIMA_CORREO, errores.correoInvalido)
    .pipe(z.email(errores.correoInvalido)),
  contrasena: z
    .string()
    .min(1, errores.contrasenaObligatoria)
    .max(LONGITUD_MAXIMA_CONTRASENA, errores.contrasenaLarga),
});

export type EntradaFormularioIngreso = z.input<typeof esquemaFormularioIngreso>;
export type ValoresFormularioIngreso = z.output<typeof esquemaFormularioIngreso>;
