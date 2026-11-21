import { esquemaNombreEscenarioMock, type NombreEscenarioMock } from "@/shared/config/env";
import { escribirDb, leerDb } from "./db";
import { handlerSesion } from "./handlers/sesion";
import { ESCENARIOS } from "./scenarios";
import { validarEntrada } from "./utils";

// TODO: borrar src/mock-server/ cuando los adaptadores http/ hablen con el backend real (SPEC 20).
export const servidorMock = {
  sesion: handlerSesion,
} as const;

export function reiniciarServidorMock(escenario: NombreEscenarioMock = "demo"): void {
  const nombre = validarEntrada(esquemaNombreEscenarioMock, escenario);
  escribirDb(() => ESCENARIOS[nombre]());
}

export function obtenerEscenarioActual(): NombreEscenarioMock {
  return leerDb().escenario;
}

export type { NombreEscenarioMock };
