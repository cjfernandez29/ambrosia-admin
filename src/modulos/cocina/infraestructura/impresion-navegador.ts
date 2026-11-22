import type { ServicioImpresion } from "../dominio/servicio-impresion";

export function crearServicioImpresionNavegador(): ServicioImpresion {
  return {
    imprimir() {
      window.print();
    },
  };
}
