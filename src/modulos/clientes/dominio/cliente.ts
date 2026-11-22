import { z } from "zod";

export const OBJETIVOS = ["bajar_peso", "mantener_peso", "subir_peso"] as const;
export const TAMANO_PAGINA_FICHA = 5;
export const TAMANO_PAGINA_CLIENTES = 10;

export type Objetivo = (typeof OBJETIVOS)[number];

export interface ControlHoy {
  hecho: boolean;
  almuerzoKcal: number | null;
}

export interface ClienteResumen {
  id: string;
  nombre: string;
  registradoEn: string;
  edad: number;
  imc: number;
  objetivo: Objetivo;
  ultimoPedidoEn: string | null;
  controlHoy: ControlHoy;
}

export interface ClienteFicha extends ClienteResumen {
  sexo: "femenino" | "masculino";
  tallaCm: number;
  pesoKg: number;
  comidasPorDia: number;
  alergias: string[];
  noMeGusta: string[];
}

export interface ComentarioCliente {
  fecha: string;
  texto: string;
}

export interface PedidoHistorial {
  codigo: string;
  plato: string;
  fecha: string;
  totalCentimos: number;
}

export interface FiltroClientes {
  q?: string;
  pagina: number;
}

export const esquemaIdCliente = z.string().regex(/^[a-z0-9-]{1,64}$/, "Cliente no válido.");
export const esquemaNumeroPagina = z.number().int().min(1);

export function tieneMasPaginas(pagina: {
  pagina: number;
  tamano: number;
  total: number;
}): boolean {
  return pagina.pagina * pagina.tamano < pagina.total;
}
