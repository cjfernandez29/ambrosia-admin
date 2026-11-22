import type { ReiniciadorDatos } from "../dominio/reiniciador-datos";

export async function reiniciarDatosDemo(reiniciador: ReiniciadorDatos): Promise<void> {
  await reiniciador.reiniciar();
}
