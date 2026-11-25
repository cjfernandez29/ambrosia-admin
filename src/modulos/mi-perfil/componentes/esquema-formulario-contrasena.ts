import { z } from "zod";
import {
  LONGITUD_MAXIMA_CONTRASENA,
  esquemaCambioContrasena,
  type CambioContrasena,
} from "../dominio/cambio-contrasena";
import { textosMiPerfil } from "./mi-perfil.textos";

export const esquemaFormularioContrasena = z
  .object({
    contrasenaActual: z.string(),
    contrasenaNueva: z.string(),
    repetirContrasena: z.string().max(LONGITUD_MAXIMA_CONTRASENA),
  })
  .superRefine((valores, contexto) => {
    const resultado = esquemaCambioContrasena.safeParse(valores);
    if (!resultado.success) {
      for (const problema of resultado.error.issues) {
        contexto.addIssue({ code: "custom", path: problema.path, message: problema.message });
      }
    }
    if (valores.repetirContrasena !== valores.contrasenaNueva) {
      contexto.addIssue({
        code: "custom",
        path: ["repetirContrasena"],
        message: textosMiPerfil.contrasena.noCoinciden,
      });
    }
  });

export type ValoresFormularioContrasena = z.infer<typeof esquemaFormularioContrasena>;

export const VALORES_CONTRASENA_VACIOS: ValoresFormularioContrasena = {
  contrasenaActual: "",
  contrasenaNueva: "",
  repetirContrasena: "",
};

export function aCambioContrasena(valores: ValoresFormularioContrasena): CambioContrasena {
  return { contrasenaActual: valores.contrasenaActual, contrasenaNueva: valores.contrasenaNueva };
}
