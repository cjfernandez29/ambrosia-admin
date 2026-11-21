import {
  Bike,
  CalendarDays,
  ChefHat,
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

const { secciones, avisoBloqueada } = textosNavegacion;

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
    id: "cocina",
    etiqueta: secciones.cocina,
    icono: ChefHat,
    ruta: RUTAS.cocina,
    bloqueada: null,
    claveContador: "porPreparar",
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
    id: "produccion",
    etiqueta: secciones.produccion,
    icono: Scale,
    ruta: RUTAS.produccion,
    bloqueada: null,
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
  {
    id: "misEntregas",
    etiqueta: secciones.misEntregas,
    icono: Bike,
    ruta: RUTAS.misEntregas,
    bloqueada: null,
    claveContador: null,
  },
] as const satisfies readonly SeccionNavegacion[];

export type IdSeccion = (typeof seccionesNavegacion)[number]["id"];

export function seccionesDe(rol: RolEquipo): SeccionNavegacion[] {
  return seccionesNavegacion.filter((seccion) => puedeVerRuta(rol, seccion.ruta));
}

export function buscarSeccion(id: IdSeccion): SeccionNavegacion {
  return seccionesNavegacion.find((seccion) => seccion.id === id) as SeccionNavegacion;
}
