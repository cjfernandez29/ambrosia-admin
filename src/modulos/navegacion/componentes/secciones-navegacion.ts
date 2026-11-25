import {
  Bike,
  BookOpen,
  CalendarDays,
  ChefHat,
  ClipboardCheck,
  ClipboardList,
  LayoutDashboard,
  Repeat,
  Salad,
  Scale,
  Settings,
  Truck,
  UserCog,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { puedeVerRuta, type RolEquipo } from "@/modulos/autenticacion";
import { RUTAS } from "@/shared/config/routes";
import { textosNavegacion } from "./navegacion.textos";

export type ClaveContador = "pagosPorConfirmar" | "porPreparar" | "listos";

export type ContadoresMenu = Partial<Record<ClaveContador, number>>;

export interface SeccionNavegacion {
  id: string;
  etiqueta: string;
  icono: LucideIcon;
  ruta: string;
  bloqueada: string | null;
  claveContador: ClaveContador | null;
}

const { secciones, grupos, avisoBloqueada } = textosNavegacion;

export const seccionesNavegacion = [
  {
    id: "dashboard",
    etiqueta: secciones.dashboard,
    icono: LayoutDashboard,
    ruta: RUTAS.dashboard,
    bloqueada: null,
    claveContador: null,
  },
  {
    id: "pedidos",
    etiqueta: secciones.pedidos,
    icono: ClipboardList,
    ruta: RUTAS.pedidos,
    bloqueada: null,
    claveContador: null,
  },
  {
    id: "pagos",
    etiqueta: secciones.pagos,
    icono: Wallet,
    ruta: RUTAS.pagos,
    bloqueada: null,
    claveContador: "pagosPorConfirmar",
  },
  {
    id: "cocina",
    etiqueta: secciones.cocina,
    icono: ChefHat,
    ruta: RUTAS.cocina,
    bloqueada: null,
    claveContador: "porPreparar",
  },
  {
    id: "produccion",
    etiqueta: secciones.produccion,
    icono: Scale,
    ruta: RUTAS.produccion,
    bloqueada: null,
    claveContador: null,
  },
  {
    id: "asignar",
    etiqueta: secciones.asignar,
    icono: Truck,
    ruta: RUTAS.asignarEntregas,
    bloqueada: null,
    claveContador: "listos",
  },
  {
    id: "pedidosAsignados",
    etiqueta: secciones.pedidosAsignados,
    icono: ClipboardCheck,
    ruta: RUTAS.pedidosAsignados,
    bloqueada: null,
    claveContador: null,
  },
  {
    id: "misEntregas",
    etiqueta: secciones.misEntregas,
    icono: Bike,
    ruta: RUTAS.misEntregas,
    bloqueada: null,
    claveContador: null,
  },
  {
    id: "menuDelDia",
    etiqueta: secciones.menuDelDia,
    icono: CalendarDays,
    ruta: RUTAS.menuDelDia,
    bloqueada: null,
    claveContador: null,
  },
  {
    id: "platos",
    etiqueta: secciones.platos,
    icono: Salad,
    ruta: RUTAS.platos,
    bloqueada: null,
    claveContador: null,
  },
  {
    id: "clientes",
    etiqueta: secciones.clientes,
    icono: Users,
    ruta: RUTAS.clientes,
    bloqueada: null,
    claveContador: null,
  },
  {
    id: "suscripciones",
    etiqueta: secciones.suscripciones,
    icono: Repeat,
    ruta: RUTAS.suscripciones,
    bloqueada: avisoBloqueada.suscripciones,
    claveContador: null,
  },
  {
    id: "usuarios",
    etiqueta: secciones.usuarios,
    icono: UserCog,
    ruta: RUTAS.usuarios,
    bloqueada: null,
    claveContador: null,
  },
  {
    id: "configuracion",
    etiqueta: secciones.configuracion,
    icono: Settings,
    ruta: RUTAS.configuracion,
    bloqueada: null,
    claveContador: null,
  },
] as const satisfies readonly SeccionNavegacion[];

export type IdSeccion = (typeof seccionesNavegacion)[number]["id"];

export interface DefinicionGrupo {
  id: string;
  etiqueta: string;
  icono: LucideIcon;
  secciones: readonly IdSeccion[];
}

export const seccionesSinGrupo = ["dashboard"] as const satisfies readonly IdSeccion[];

export const gruposNavegacion = [
  {
    id: "pedidos",
    etiqueta: grupos.pedidos,
    icono: ClipboardList,
    secciones: ["pedidos", "pagos"],
  },
  {
    id: "cocina",
    etiqueta: grupos.cocina,
    icono: ChefHat,
    secciones: ["cocina", "produccion"],
  },
  {
    id: "seguimientoEntregas",
    etiqueta: grupos.seguimientoEntregas,
    icono: Truck,
    secciones: ["asignar", "pedidosAsignados", "misEntregas"],
  },
  {
    id: "catalogo",
    etiqueta: grupos.catalogo,
    icono: BookOpen,
    secciones: ["menuDelDia", "platos"],
  },
  {
    id: "clientes",
    etiqueta: grupos.clientes,
    icono: Users,
    secciones: ["clientes", "suscripciones"],
  },
  {
    id: "administracion",
    etiqueta: grupos.administracion,
    icono: Settings,
    secciones: ["usuarios", "configuracion"],
  },
] as const satisfies readonly DefinicionGrupo[];

export type IdGrupo = (typeof gruposNavegacion)[number]["id"];

export interface GrupoNavegacion {
  id: IdGrupo;
  etiqueta: string;
  icono: LucideIcon;
  secciones: SeccionNavegacion[];
}

export function seccionesDe(rol: RolEquipo): SeccionNavegacion[] {
  return seccionesNavegacion.filter((seccion) => puedeVerRuta(rol, seccion.ruta));
}

export function buscarSeccion(id: IdSeccion): SeccionNavegacion {
  return seccionesNavegacion.find((seccion) => seccion.id === id) as SeccionNavegacion;
}

export function agruparSecciones(visibles: readonly SeccionNavegacion[]): {
  sueltas: SeccionNavegacion[];
  grupos: GrupoNavegacion[];
} {
  const ids = new Set(visibles.map(({ id }) => id));
  const sinGrupo: readonly string[] = seccionesSinGrupo;
  const agrupados = gruposNavegacion
    .map((grupo) => ({
      id: grupo.id,
      etiqueta: grupo.etiqueta,
      icono: grupo.icono,
      secciones: grupo.secciones.filter((id) => ids.has(id)).map(buscarSeccion),
    }))
    .filter((grupo) => grupo.secciones.length > 0);
  return {
    sueltas: visibles.filter(({ id }) => sinGrupo.includes(id)),
    grupos: agrupados,
  };
}

export function grupoDeSeccion(id: IdSeccion | null): IdGrupo | null {
  if (!id) return null;
  const lista: readonly { id: IdGrupo; secciones: readonly string[] }[] = gruposNavegacion;
  return lista.find((grupo) => grupo.secciones.includes(id))?.id ?? null;
}
