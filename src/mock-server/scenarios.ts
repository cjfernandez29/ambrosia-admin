import type { NombreEscenarioMock } from "@/shared/config/env";
import type { Db, UsuarioEquipoDb } from "./db";
import { USUARIOS_EQUIPO_DEMO } from "./seed";
import { ahora } from "./utils";

function usuariosDelEquipo(momento: Date): UsuarioEquipoDb[] {
  const fecha = momento.toISOString();
  return USUARIOS_EQUIPO_DEMO.map(({ id, nombre, correo, rol, activo }) => ({
    id,
    nombre,
    correo,
    rol,
    activo,
    creadoEn: fecha,
    actualizadoEn: fecha,
  }));
}

function demo(): Db {
  return {
    version: 1,
    escenario: "demo",
    usuariosEquipo: usuariosDelEquipo(ahora()),
    sesion: null,
    intentosIngreso: {},
  };
}

export const ESCENARIOS: Readonly<Record<NombreEscenarioMock, () => Db>> = Object.freeze({
  demo,
});
