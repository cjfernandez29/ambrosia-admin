import type { ServicioImpresion } from "../dominio/servicio-impresion";

export function imprimirEtiqueta(servicio: ServicioImpresion): void {
  servicio.imprimir();
}
