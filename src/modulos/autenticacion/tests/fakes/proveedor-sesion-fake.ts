import type { CredencialesIngreso } from "../../dominio/credenciales-ingreso";
import type { ProveedorSesion } from "../../dominio/proveedor-sesion";
import type { RolEquipo } from "../../dominio/rol-equipo";
import type { Sesion } from "../../dominio/sesion";

const USUARIOS_DE_PRUEBA = {
  administrador: {
    id: "usuario-administrador",
    nombre: "Ana Castillo",
    correo: "administrador@ambrosia.com",
    rol: "administrador",
    iniciales: "AC",
  },
  cocinero: {
    id: "usuario-cocinero",
    nombre: "Luis Mendoza",
    correo: "cocinero@ambrosia.com",
    rol: "cocinero",
    iniciales: "LM",
  },
  repartidor: {
    id: "usuario-repartidor-1",
    nombre: "Pedro Silva",
    correo: "repartidor1@ambrosia.com",
    rol: "repartidor",
    iniciales: "PS",
  },
} as const satisfies Record<RolEquipo, Sesion["usuario"]>;

export const EXPIRA_DE_PRUEBA = new Date("2026-11-21T22:00:00.000Z");

export function crearSesionDePrueba(
  rol: RolEquipo = "administrador",
  expiraEn: Date = EXPIRA_DE_PRUEBA,
): Sesion {
  return { usuario: { ...USUARIOS_DE_PRUEBA[rol] }, expiraEn: new Date(expiraEn) };
}

export function crearSesionVigente(rol: RolEquipo = "administrador"): Sesion {
  return crearSesionDePrueba(rol, new Date(Date.now() + 60 * 60 * 1000));
}

export interface ProveedorSesionFake extends ProveedorSesion {
  sesionGuardada: Sesion | null;
  credencialesRecibidas: CredencialesIngreso[];
  llamadas: { iniciar: number; obtener: number; cerrar: number };
  fallarAlIniciar: Error | null;
}

export function crearProveedorSesionFake(inicial: Sesion | null = null): ProveedorSesionFake {
  const fake: ProveedorSesionFake = {
    sesionGuardada: inicial,
    credencialesRecibidas: [],
    llamadas: { iniciar: 0, obtener: 0, cerrar: 0 },
    fallarAlIniciar: null,
    async iniciarSesion(credenciales) {
      fake.llamadas.iniciar += 1;
      fake.credencialesRecibidas.push(credenciales);
      if (fake.fallarAlIniciar) throw fake.fallarAlIniciar;
      fake.sesionGuardada = crearSesionVigente();
      return fake.sesionGuardada;
    },
    async obtenerSesion() {
      fake.llamadas.obtener += 1;
      return fake.sesionGuardada;
    },
    async cerrarSesion() {
      fake.llamadas.cerrar += 1;
      fake.sesionGuardada = null;
    },
  };
  return fake;
}
