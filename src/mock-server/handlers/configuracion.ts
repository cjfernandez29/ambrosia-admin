import {
  esquemaGuardarFranjasDto,
  esquemaGuardarMetodosPagoDto,
  esquemaGuardarZonasDto,
  esquemaHorarioPedidosDto,
  type ConfiguracionDto,
} from "@/api";
import { escribirDb, leerDb } from "../db";
import { exigirRol } from "../reglas/permisos";
import { validarEntrada } from "../utils";

const ROLES = ["administrador"] as const;

export const handlerConfiguracion = {
  obtener(): ConfiguracionDto {
    const db = leerDb();
    exigirRol(db, ROLES);
    return db.configuracion;
  },

  guardarPedidos(entrada: unknown): ConfiguracionDto {
    exigirRol(leerDb(), ROLES);
    const pedidos = validarEntrada(esquemaHorarioPedidosDto, entrada);
    return escribirDb((db) => ({ ...db, configuracion: { ...db.configuracion, pedidos } }))
      .configuracion;
  },

  guardarFranjas(entrada: unknown): ConfiguracionDto {
    exigirRol(leerDb(), ROLES);
    const { franjas } = validarEntrada(esquemaGuardarFranjasDto, entrada);
    return escribirDb((db) => ({ ...db, configuracion: { ...db.configuracion, franjas } }))
      .configuracion;
  },

  guardarZonas(entrada: unknown): ConfiguracionDto {
    exigirRol(leerDb(), ROLES);
    const { zonas } = validarEntrada(esquemaGuardarZonasDto, entrada);
    return escribirDb((db) => ({ ...db, configuracion: { ...db.configuracion, zonas } }))
      .configuracion;
  },

  guardarMetodosPago(entrada: unknown): ConfiguracionDto {
    exigirRol(leerDb(), ROLES);
    const { metodosPago } = validarEntrada(esquemaGuardarMetodosPagoDto, entrada);
    return escribirDb((db) => ({ ...db, configuracion: { ...db.configuracion, metodosPago } }))
      .configuracion;
  },
};
