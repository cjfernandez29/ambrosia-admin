import type { NombreEscenarioMock } from "@/shared/config/env";
import { claveDiaLima } from "@/shared/utils/dates";
import type { Db, UsuarioEquipoDb } from "./db";
import { construirPlatoCatalogo } from "./calculos/plato";
import { CONFIGURACION_DEMO, USUARIOS_EQUIPO_DEMO } from "./seed";
import { CATEGORIAS_PLATO_DEMO } from "./seeds/categorias-plato";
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

function unidadDeCategoria(categoria: string): "g" | "ml" {
  return CATEGORIAS_PLATO_DEMO.find(({ id }) => id === categoria)?.unidad ?? "g";
}

function demo(): Db {
  return {
    version: 1,
    escenario: "demo",
    usuariosEquipo: usuariosDelEquipo(ahora()),
    sesion: null,
    intentosIngreso: {},
    configuracion: clonar(CONFIGURACION_DEMO),
    categoriasPlato: CATEGORIAS_PLATO_DEMO.map((categoria) => ({ ...categoria })),
    platos: PLATOS_DEMO.map(({ id, codigo, plato }) =>
      construirPlatoCatalogo(id, codigo, plato, unidadDeCategoria(plato.categoria)),
    ),
    menusDelDia: { [claveDiaLima(ahora())]: clonar(MENU_DEL_DIA_DEMO) },
    clientes: clonar(CLIENTES_DEMO).map((cliente) => ({ ...cliente })),
    pedidos: crearPedidosDemo(claveDiaLima(ahora())),
  };
}

export function renovarDiaDemo(db: Db): Db {
  if (db.escenario !== "demo") return db;
  const hoy = claveDiaLima(ahora());
  if (db.pedidos.some((pedido) => pedido.dia === hoy)) return db;
  const sinSemilla = db.pedidos.filter((pedido) => !/^pedido-am-04(1\d|2[0-3])$/.test(pedido.id));
  const menusDelDia = db.menusDelDia[hoy]
    ? db.menusDelDia
    : { ...db.menusDelDia, [hoy]: clonar(MENU_DEL_DIA_DEMO) };
  return { ...db, menusDelDia, pedidos: [...sinSemilla, ...crearPedidosDemo(hoy)] };
}

export const ESCENARIOS: Readonly<Record<NombreEscenarioMock, () => Db>> = Object.freeze({
  demo,
});
