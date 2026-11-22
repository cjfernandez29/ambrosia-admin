import type { NombreEscenarioMock } from "@/shared/config/env";
import { claveDiaLima } from "@/shared/utils/dates";
import type { Db, UsuarioEquipoDb } from "./db";
import { construirPlatoCatalogo } from "./calculos/plato";
import { CONFIGURACION_DEMO, USUARIOS_EQUIPO_DEMO } from "./seed";
import { CLIENTES_DEMO } from "./seeds/clientes";
import { crearPedidosDemo } from "./seeds/pedidos";
import { MENU_DEL_DIA_DEMO } from "./seeds/menu-del-dia";
import { PLATOS_DEMO } from "./seeds/platos";
import { ahora, clonar } from "./utils";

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
    configuracion: clonar(CONFIGURACION_DEMO),
    platos: PLATOS_DEMO.map(({ id, codigo, plato }) => construirPlatoCatalogo(id, codigo, plato)),
    menusDelDia: { [claveDiaLima(ahora())]: clonar(MENU_DEL_DIA_DEMO) },
    clientes: clonar(CLIENTES_DEMO).map((cliente) => ({ ...cliente })),
    pedidos: crearPedidosDemo(claveDiaLima(ahora())),
  };
}

export const ESCENARIOS: Readonly<Record<NombreEscenarioMock, () => Db>> = Object.freeze({
  demo,
});
