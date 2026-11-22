import { esquemaNombreEscenarioMock, type NombreEscenarioMock } from "@/shared/config/env";
import { escribirDb, leerDb } from "./db";
import { olvidarContrasenas } from "./reglas/credenciales";
import { handlerClientes } from "./handlers/clientes";
import { handlerCocina } from "./handlers/cocina";
import { handlerConfiguracion } from "./handlers/configuracion";
import { handlerDashboard } from "./handlers/dashboard";
import { handlerDemo } from "./handlers/demo";
import { handlerEntregas } from "./handlers/entregas";
import { handlerMenuDelDia } from "./handlers/menu-del-dia";
import { handlerPagos } from "./handlers/pagos";
import { handlerPedidos } from "./handlers/pedidos";
import { handlerPlatos } from "./handlers/platos";
import { handlerProduccion } from "./handlers/produccion";
import { handlerSesion } from "./handlers/sesion";
import { handlerUsuarios } from "./handlers/usuarios";
import { ESCENARIOS } from "./scenarios";
import { validarEntrada } from "./utils";

// TODO: borrar src/mock-server/ cuando los adaptadores http/ hablen con el backend real (BACKEND.md, SPEC 20).
export const servidorMock = {
  sesion: handlerSesion,
  configuracion: handlerConfiguracion,
  platos: handlerPlatos,
  menuDelDia: handlerMenuDelDia,
  clientes: handlerClientes,
  pedidos: handlerPedidos,
  pagos: handlerPagos,
  cocina: handlerCocina,
  produccion: handlerProduccion,
  entregas: handlerEntregas,
  dashboard: handlerDashboard,
  usuarios: handlerUsuarios,
  demo: handlerDemo,
} as const;

export function reiniciarServidorMock(escenario: NombreEscenarioMock = "demo"): void {
  const nombre = validarEntrada(esquemaNombreEscenarioMock, escenario);
  olvidarContrasenas();
  escribirDb(() => ESCENARIOS[nombre]());
}

export function obtenerEscenarioActual(): NombreEscenarioMock {
  return leerDb().escenario;
}

export type { NombreEscenarioMock };
