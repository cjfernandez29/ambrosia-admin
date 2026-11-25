import {
  esquemaGuardarFranjasDto,
  esquemaGuardarMetodosPagoDto,
  esquemaGuardarPuntosRecojoDto,
  esquemaGuardarZonasDto,
  esquemaHorarioPedidosDto,
  type ConfiguracionDto,
} from "@/api";
import { escribirDb, leerDb } from "../db";
import { exigirRol } from "../reglas/permisos";
import { generarId, validarEntrada } from "../utils";

const ROLES = ["administrador"] as const;

function conId<T extends { id?: string | undefined }>(
  items: readonly T[],
  prefijo: string,
): (Omit<T, "id"> & { id: string })[] {
  return items.map((item) => ({ ...item, id: item.id ?? generarId(prefijo) }));
}

function guardarBloque(cambio: Partial<ConfiguracionDto>): ConfiguracionDto {
  return escribirDb((db) => ({ ...db, configuracion: { ...db.configuracion, ...cambio } }))
    .configuracion;
}

export const handlerConfiguracion = {
  obtener(): ConfiguracionDto {
    const db = leerDb();
    exigirRol(db, ROLES);
    return db.configuracion;
  },

  guardarPedidos(entrada: unknown): ConfiguracionDto {
    exigirRol(leerDb(), ROLES);
    const pedidos = validarEntrada(esquemaHorarioPedidosDto, entrada);
    return guardarBloque({ pedidos });
  },

  guardarFranjas(entrada: unknown): ConfiguracionDto {
    exigirRol(leerDb(), ROLES);
    const { franjas } = validarEntrada(esquemaGuardarFranjasDto, entrada);
    const ordenadas = conId(franjas, "franja").sort((a, b) => a.inicio.localeCompare(b.inicio));
    return guardarBloque({ franjas: ordenadas });
  },

  guardarZonas(entrada: unknown): ConfiguracionDto {
    exigirRol(leerDb(), ROLES);
    const { zonas } = validarEntrada(esquemaGuardarZonasDto, entrada);
    return guardarBloque({ zonas: conId(zonas, "zona") });
  },

  guardarPuntosRecojo(entrada: unknown): ConfiguracionDto {
    exigirRol(leerDb(), ROLES);
    const { puntosRecojo } = validarEntrada(esquemaGuardarPuntosRecojoDto, entrada);
    return guardarBloque({ puntosRecojo: conId(puntosRecojo, "recojo") });
  },

  guardarMetodosPago(entrada: unknown): ConfiguracionDto {
    exigirRol(leerDb(), ROLES);
    const { metodosPago } = validarEntrada(esquemaGuardarMetodosPagoDto, entrada);
    return guardarBloque({ metodosPago: conId(metodosPago, "metodo") });
  },
};
