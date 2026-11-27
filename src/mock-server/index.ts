import { esquemaNombreEscenarioMock, type NombreEscenarioMock } from "@/shared/config/env";
import { escribirDb, leerDb } from "./db";
import { olvidarContrasenas } from "./reglas/credenciales";
import { handlerClientes } from "./handlers/clientes";
import { handlerCocina } from "./handlers/cocina";
import { handlerConfiguracion } from "./handlers/configuracion";
import { handlerCuenta } from "./handlers/cuenta";
import { handlerDashboard } from "./handlers/dashboard";
import { handlerEntregas } from "./handlers/entregas";
import { handlerCategoriasPlato } from "./handlers/categorias-plato";
import { handlerMenuDelDia } from "./handlers/menu-del-dia";
import { handlerPagos } from "./handlers/pagos";
import { handlerPedidos } from "./handlers/pedidos";
import { handlerPlatos } from "./handlers/platos";
import { handlerProduccion } from "./handlers/produccion";
import { handlerSesion } from "./handlers/sesion";
import { handlerUsuarios } from "./handlers/usuarios";
import { ESCENARIOS } from "./scenarios";
import { validarEntrada } from "./utils";

// TODO: borrar src/mock-server/ cuando los adaptadores http/ hablen con el backend real (specs-backend/admin/BACKEND.md, SPEC 20).
export const servidorMock = {
  sesion: handlerSesion,
  configuracion: handlerConfiguracion,
  platos: handlerPlatos,
  categoriasPlato: handlerCategoriasPlato,
  menuDelDia: handlerMenuDelDia,
  clientes: handlerClientes,
  pedidos: handlerPedidos,
  pagos: handlerPagos,
  cocina: handlerCocina,
  produccion: handlerProduccion,
  entregas: handlerEntregas,
  dashboard: handlerDashboard,
  usuarios: handlerUsuarios,
  cuenta: handlerCuenta,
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
