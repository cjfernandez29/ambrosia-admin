import { crearErrorApi, type RolEquipoDto } from "@/api";
import type { Db, PedidoDb, UsuarioEquipoDb } from "../db";
import { ahora } from "../utils";

export function exigirSesion(db: Db): UsuarioEquipoDb {
  const { sesion } = db;
  if (!sesion || new Date(sesion.expiraEn).getTime() <= ahora().getTime()) {
    throw crearErrorApi("NO_AUTENTICADO", "No hay una sesión activa.");
  }
  const usuario = db.usuariosEquipo.find(({ id }) => id === sesion.usuarioId);
  if (!usuario || !usuario.activo) {
    throw crearErrorApi("NO_AUTENTICADO", "No hay una sesión activa.");
  }
  return usuario;
}

export function exigirRol(db: Db, roles: readonly RolEquipoDto[]): UsuarioEquipoDb {
  const usuario = exigirSesion(db);
  if (!roles.includes(usuario.rol)) {
    throw crearErrorApi("SIN_PERMISO", "Tu rol no tiene permiso para esta acción.");
  }
  return usuario;
}

export function exigirRepartidorDelPedido(usuario: UsuarioEquipoDb, pedido: PedidoDb): void {
  if (pedido.repartidor?.id !== usuario.id) {
    throw crearErrorApi("NO_ENCONTRADO", "El pedido no existe.");
  }
}
