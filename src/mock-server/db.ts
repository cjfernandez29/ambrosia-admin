import { z } from "zod";
import {
  LONGITUD_MAXIMA_CORREO,
  crearErrorApi,
  esquemaFechaIso,
  esquemaId,
  esquemaRolEquipoDto,
} from "@/api";
import { env, esquemaNombreEscenarioMock } from "@/shared/config/env";
import { crearAlmacenamientoValidado } from "@/shared/infraestructura/local-storage";
import { ESCENARIOS } from "./scenarios";
import { clonar } from "./utils";

export const CLAVE_DB = "ambrosia-admin:servidor-mock:v1";

export const MAXIMO_USUARIOS_EQUIPO = 200;

export const esquemaUsuarioEquipoDb = z.object({
  id: esquemaId,
  nombre: z.string().trim().min(2).max(80),
  correo: z.email().max(LONGITUD_MAXIMA_CORREO).toLowerCase(),
  rol: esquemaRolEquipoDto,
  activo: z.boolean(),
  creadoEn: esquemaFechaIso,
  actualizadoEn: esquemaFechaIso,
});

export const esquemaSesionDb = z.object({
  usuarioId: esquemaId,
  iniciadaEn: esquemaFechaIso,
  expiraEn: esquemaFechaIso,
});

export const esquemaIntentoIngresoDb = z.object({
  fallos: z.number().int().min(0).max(1000),
  bloqueadoHasta: esquemaFechaIso.nullable(),
});

export const esquemaDb = z
  .object({
    version: z.literal(1),
    escenario: esquemaNombreEscenarioMock,
    usuariosEquipo: z.array(esquemaUsuarioEquipoDb).max(MAXIMO_USUARIOS_EQUIPO),
    sesion: esquemaSesionDb.nullable(),
    intentosIngreso: z
      .record(z.string().min(1).max(LONGITUD_MAXIMA_CORREO), esquemaIntentoIngresoDb)
      .default({}),
  })
  .superRefine((db, contexto) => {
    const ids = new Set(db.usuariosEquipo.map(({ id }) => id));
    const correos = new Set(db.usuariosEquipo.map(({ correo }) => correo));
    if (ids.size !== db.usuariosEquipo.length || correos.size !== db.usuariosEquipo.length) {
      contexto.addIssue({ code: "custom", path: ["usuariosEquipo"], message: "Duplicados" });
    }
  });

export type UsuarioEquipoDb = z.infer<typeof esquemaUsuarioEquipoDb>;
export type SesionDb = z.infer<typeof esquemaSesionDb>;
export type IntentoIngresoDb = z.infer<typeof esquemaIntentoIngresoDb>;
export type Db = z.infer<typeof esquemaDb>;

const almacen = crearAlmacenamientoValidado(CLAVE_DB, esquemaDb);

let estado: Db | null = null;

function iniciar(): Db {
  const persistida = almacen.leer();
  if (persistida) return persistida;
  const inicial = esquemaDb.parse(ESCENARIOS[env.escenarioMock]());
  almacen.guardar(inicial);
  return inicial;
}

function obtenerEstado(): Db {
  estado ??= iniciar();
  return estado;
}

export function leerDb(): Db {
  return clonar(obtenerEstado());
}

export function escribirDb(cambio: (db: Db) => Db): Db {
  const resultado = esquemaDb.safeParse(cambio(leerDb()));
  if (!resultado.success) {
    throw crearErrorApi("INTERNO", "El servidor mock intentó guardar datos inválidos.");
  }
  estado = resultado.data;
  almacen.guardar(estado);
  return clonar(estado);
}
