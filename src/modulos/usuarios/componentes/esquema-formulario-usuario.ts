import { z } from "zod";
import {
  LONGITUD_MAXIMA_CONTRASENA,
  LONGITUD_MINIMA_CONTRASENA,
  ROLES,
  type CambiosUsuario,
  type NuevoUsuario,
  type UsuarioEquipo,
} from "../dominio/usuario-equipo";
import { textosUsuarios } from "./usuarios.textos";

const textos = textosUsuarios.formulario;

export type ModoFormularioUsuario = "crear" | "editar";

export function crearEsquemaFormularioUsuario(modo: ModoFormularioUsuario) {
  return z.object({
    nombre: z.string().trim().min(2, textos.nombreRequerido).max(80, textos.nombreRequerido),
    correo: z
      .string()
      .trim()
      .toLowerCase()
      .max(254, textos.correoInvalido)
      .pipe(z.email(textos.correoInvalido)),
    contrasena: z
      .string()
      .max(LONGITUD_MAXIMA_CONTRASENA)
      .refine(
        (valor) =>
          modo === "crear"
            ? valor.length >= LONGITUD_MINIMA_CONTRASENA
            : valor === "" || valor.length >= LONGITUD_MINIMA_CONTRASENA,
        modo === "crear" ? textos.contrasenaRequerida : textos.contrasenaCorta,
      ),
    rol: z.enum(ROLES),
  });
}

export type ValoresFormularioUsuario = z.infer<ReturnType<typeof crearEsquemaFormularioUsuario>>;

export const VALORES_USUARIO_NUEVO: ValoresFormularioUsuario = {
  nombre: "",
  correo: "",
  contrasena: "",
  rol: "repartidor",
};

export function aValoresFormulario(usuario: UsuarioEquipo): ValoresFormularioUsuario {
  return { nombre: usuario.nombre, correo: usuario.correo, contrasena: "", rol: usuario.rol };
}

export function aNuevoUsuario(valores: ValoresFormularioUsuario): NuevoUsuario {
  return {
    nombre: valores.nombre,
    correo: valores.correo,
    contrasena: valores.contrasena,
    rol: valores.rol,
  };
}

export function aCambiosUsuario(
  valores: ValoresFormularioUsuario,
  original: UsuarioEquipo,
): CambiosUsuario {
  return {
    ...(valores.nombre !== original.nombre ? { nombre: valores.nombre } : {}),
    ...(valores.correo !== original.correo ? { correo: valores.correo } : {}),
    ...(valores.rol !== original.rol ? { rol: valores.rol } : {}),
    ...(valores.contrasena ? { contrasena: valores.contrasena } : {}),
  };
}
