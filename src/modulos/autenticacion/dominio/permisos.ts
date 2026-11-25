import type { RolEquipo } from "./rol-equipo";

export interface PermisosRol {
  rutaInicial: string;
  rutas: readonly string[];
}

export const PERMISOS_POR_ROL = {
  administrador: {
    rutaInicial: "/dashboard",
    rutas: [
      "/dashboard",
      "/pedidos",
      "/pagos",
      "/menu-del-dia",
      "/platos",
      "/clientes",
      "/suscripciones",
      "/cocina",
      "/asignar-entregas",
      "/pedidos-asignados",
      "/produccion",
      "/usuarios",
      "/configuracion",
      "/mi-perfil",
    ],
  },
  cocinero: {
    rutaInicial: "/cocina",
    rutas: ["/cocina", "/produccion", "/mi-perfil"],
  },
  repartidor: {
    rutaInicial: "/mis-entregas",
    rutas: ["/mis-entregas", "/mi-perfil"],
  },
} as const satisfies Record<RolEquipo, PermisosRol>;

function sinBusqueda(ruta: string): string {
  return ruta.split(/[?#]/)[0] ?? ruta;
}

export function coincideRuta(ruta: string, base: string): boolean {
  const limpia = sinBusqueda(ruta);
  return limpia === base || limpia.startsWith(`${base}/`);
}

export function puedeVerRuta(rol: RolEquipo, ruta: string): boolean {
  const rutas: readonly string[] = PERMISOS_POR_ROL[rol].rutas;
  return rutas.some((base) => coincideRuta(ruta, base));
}

export function rutaInicialDe(rol: RolEquipo): string {
  return PERMISOS_POR_ROL[rol].rutaInicial;
}

export function rolesQuePuedenVer(ruta: string): RolEquipo[] {
  return (Object.keys(PERMISOS_POR_ROL) as RolEquipo[]).filter((rol) => puedeVerRuta(rol, ruta));
}
