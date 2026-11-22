import {
  crearErrorApi,
  esquemaCambiarEstadoUsuarioDto,
  esquemaConsultaUsuariosDto,
  esquemaCrearUsuarioDto,
  esquemaEditarUsuarioDto,
  esquemaId,
  type PaginaDto,
  type UsuarioEquipoDto,
} from "@/api";
import { escribirDb, leerDb, type Db, type UsuarioEquipoDb } from "../db";
import { registrarContrasena } from "../reglas/credenciales";
import { exigirRol } from "../reglas/permisos";
import { ahora, generarId, normalizarTexto, paginar, validarEntrada } from "../utils";

const ROLES = ["administrador"] as const;

function aDto(usuario: UsuarioEquipoDb): UsuarioEquipoDto {
  return {
    id: usuario.id,
    nombre: usuario.nombre,
    correo: usuario.correo,
    rol: usuario.rol,
    activo: usuario.activo,
    creadoEn: usuario.creadoEn,
  };
}

function buscarUsuario(db: Db, id: unknown): UsuarioEquipoDb {
  const idValido = validarEntrada(esquemaId, id);
  const usuario = db.usuariosEquipo.find((candidato) => candidato.id === idValido);
  if (!usuario) throw crearErrorApi("NO_ENCONTRADO", "El usuario no existe.");
  return usuario;
}

function exigirCorreoLibre(db: Db, correo: string, ignorarId?: string): void {
  if (db.usuariosEquipo.some((usuario) => usuario.id !== ignorarId && usuario.correo === correo)) {
    throw crearErrorApi("CONFLICTO", "Ya existe un usuario con ese correo.", {
      correo: "Ya existe un usuario con ese correo.",
    });
  }
}

function esUltimoAdministradorActivo(db: Db, usuario: UsuarioEquipoDb): boolean {
  if (usuario.rol !== "administrador" || !usuario.activo) return false;
  return (
    db.usuariosEquipo.filter((candidato) => candidato.rol === "administrador" && candidato.activo)
      .length === 1
  );
}

function reemplazar(usuario: UsuarioEquipoDb): void {
  escribirDb((actual) => ({
    ...actual,
    usuariosEquipo: actual.usuariosEquipo.map((candidato) =>
      candidato.id === usuario.id ? usuario : candidato,
    ),
  }));
}

export const handlerUsuarios = {
  listar(entrada: unknown): PaginaDto<UsuarioEquipoDto> {
    const db = leerDb();
    exigirRol(db, ROLES);
    const consulta = validarEntrada(esquemaConsultaUsuariosDto, entrada ?? {});
    const texto = normalizarTexto(consulta.q ?? "");
    const filtrados = db.usuariosEquipo
      .filter(
        (usuario) =>
          !texto ||
          normalizarTexto(usuario.nombre).includes(texto) ||
          usuario.correo.includes(texto),
      )
      .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"))
      .map(aDto);
    return paginar(filtrados, consulta.pagina, consulta.tamano);
  },

  crear(entrada: unknown): UsuarioEquipoDto {
    exigirRol(leerDb(), ROLES);
    const datos = validarEntrada(esquemaCrearUsuarioDto, entrada);
    exigirCorreoLibre(leerDb(), datos.correo);
    const momento = ahora().toISOString();
    const usuario: UsuarioEquipoDb = {
      id: generarId("usuario"),
      nombre: datos.nombre,
      correo: datos.correo,
      rol: datos.rol,
      activo: true,
      creadoEn: momento,
      actualizadoEn: momento,
    };
    escribirDb((actual) => ({ ...actual, usuariosEquipo: [...actual.usuariosEquipo, usuario] }));
    registrarContrasena(usuario.id, datos.contrasena);
    return aDto(usuario);
  },

  editar(id: unknown, entrada: unknown): UsuarioEquipoDto {
    const actor = exigirRol(leerDb(), ROLES);
    const cambios = validarEntrada(esquemaEditarUsuarioDto, entrada);
    const db = leerDb();
    const usuario = buscarUsuario(db, id);
    if (cambios.correo) exigirCorreoLibre(db, cambios.correo, usuario.id);
    if (cambios.rol && cambios.rol !== usuario.rol) {
      if (usuario.id === actor.id) {
        throw crearErrorApi("REGLA_NEGOCIO", "No puedes cambiar tu propio rol.");
      }
      if (esUltimoAdministradorActivo(db, usuario)) {
        throw crearErrorApi("REGLA_NEGOCIO", "Debe quedar al menos un administrador activo.");
      }
    }
    const actualizado: UsuarioEquipoDb = {
      ...usuario,
      nombre: cambios.nombre ?? usuario.nombre,
      correo: cambios.correo ?? usuario.correo,
      rol: cambios.rol ?? usuario.rol,
      actualizadoEn: ahora().toISOString(),
    };
    reemplazar(actualizado);
    if (cambios.contrasena) registrarContrasena(usuario.id, cambios.contrasena);
    return aDto(actualizado);
  },

  cambiarEstado(id: unknown, entrada: unknown): UsuarioEquipoDto {
    const actor = exigirRol(leerDb(), ROLES);
    const { activo } = validarEntrada(esquemaCambiarEstadoUsuarioDto, entrada);
    const db = leerDb();
    const usuario = buscarUsuario(db, id);
    if (!activo && usuario.id === actor.id) {
      throw crearErrorApi("REGLA_NEGOCIO", "No puedes desactivar tu propio usuario.");
    }
    if (!activo && esUltimoAdministradorActivo(db, usuario)) {
      throw crearErrorApi("REGLA_NEGOCIO", "Debe quedar al menos un administrador activo.");
    }
    const actualizado: UsuarioEquipoDb = {
      ...usuario,
      activo,
      actualizadoEn: ahora().toISOString(),
    };
    reemplazar(actualizado);
    return aDto(actualizado);
  },
};
