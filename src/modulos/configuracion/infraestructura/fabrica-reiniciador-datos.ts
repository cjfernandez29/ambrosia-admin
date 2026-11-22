import { USAR_MOCKS } from "@/shared/config/flags";
import type { ReiniciadorDatos } from "../dominio/reiniciador-datos";
import { crearReiniciadorDatosMock } from "./mocks/reiniciador-datos-mock";

export function crearReiniciadorDatos(): ReiniciadorDatos | null {
  return USAR_MOCKS ? crearReiniciadorDatosMock() : null;
}
