import { z } from "zod";

export const INTERVALO_SONDEO_MS = 15_000;
export const TAMANO_PAGINA_CONFIRMADOS = 10;
export const TAMANO_PAGINA_PENDIENTES = 12;
export const LONGITUD_MAXIMA_MOTIVO = 200;

export type MetodoPago = "yape" | "plin" | "transferencia";

export interface PagoPendiente {
  pedidoId: string;
  codigo: string;
  hora: string;
  cliente: string;
  plato: string;
  metodo: MetodoPago;
  montoCentimos: number;
  tieneCaptura: boolean;
}

export interface PagoConfirmado {
  pedidoId: string;
  codigo: string;
  cliente: string;
  metodo: MetodoPago;
  totalCentimos: number;
}

export interface PagoResuelto {
  pedidoId: string;
  codigo: string;
  estado: "confirmado" | "rechazado";
}

export interface FiltroPagosConfirmados {
  dia: string;
  pagina: number;
}

export const esquemaIdPedido = z.string().regex(/^[a-z0-9-]{1,64}$/, "Pedido no válido.");
export const esquemaMotivoRechazo = z
  .string()
  .trim()
  .max(LONGITUD_MAXIMA_MOTIVO, "El motivo es demasiado largo.")
  .optional();
export const esquemaPaginaPendientes = z.number().int().min(1, "Página no válida.");

export const esquemaFiltroPagosConfirmados = z.object({
  dia: z.iso.date("Día no válido."),
  pagina: z.number().int().min(1),
});

const PATRON_IMAGEN_SEGURA = /^(data:image\/(png|jpeg|webp|svg\+xml)[;,]|blob:|https:\/\/)/;

export function esCapturaSegura(url: string | null): url is string {
  return url !== null && PATRON_IMAGEN_SEGURA.test(url);
}
