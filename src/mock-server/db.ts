import { z } from "zod";
import {
  LONGITUD_MAXIMA_CAPTURA,
  LONGITUD_MAXIMA_CORREO,
  MAXIMO_CATEGORIAS,
  MAXIMO_PLATOS_POR_SECCION,
  crearErrorApi,
  esquemaCategoriaPlatoDto,
  esquemaClienteFichaDto,
  esquemaComentarioClienteDto,
  esquemaConfiguracionDto,
  esquemaPagoPedidoDto,
  esquemaPedidoAdminDto,
  esquemaPedidoHistorialDto,
  esquemaDiaIso,
  esquemaFechaIso,
  esquemaPlatoCatalogoDto,
  esquemaId,
  esquemaRolEquipoDto,
} from "@/api";
import { env, esquemaNombreEscenarioMock } from "@/shared/config/env";
import { crearAlmacenamientoValidado } from "@/shared/infraestructura/local-storage";
import { ESCENARIOS, renovarDiaDemo } from "./scenarios";
import { clonar } from "./utils";

export const CLAVE_DB = "ambrosia-admin:servidor-mock:v1";

export const MAXIMO_USUARIOS_EQUIPO = 200;
export const MAXIMO_PLATOS = 500;
export const MAXIMO_CLIENTES = 2000;
export const MAXIMO_PEDIDOS = 5000;

export const esquemaUsuarioEquipoDb = z.object({
  id: esquemaId,
  nombre: z.string().trim().min(2).max(80),
  correo: z.email().max(LONGITUD_MAXIMA_CORREO).toLowerCase(),
  rol: esquemaRolEquipoDto,
  activo: z.boolean(),
  creadoEn: esquemaFechaIso,
  actualizadoEn: esquemaFechaIso,
});

export const esquemaEntradaMenuDb = z.object({ platoId: esquemaId, activo: z.boolean() });

const esquemaListaMenuDb = z.array(esquemaEntradaMenuDb).max(MAXIMO_PLATOS_POR_SECCION);

export const esquemaMenuDiaDb = z.record(esquemaId, esquemaListaMenuDb);

export const esquemaClienteDb = esquemaClienteFichaDto.omit({ imc: true }).extend({
  comentarios: z.array(esquemaComentarioClienteDto).max(500),
  historial: z.array(esquemaPedidoHistorialDto).max(1000),
});

export const esquemaPedidoDb = esquemaPedidoAdminDto.extend({
  pago: esquemaPagoPedidoDto.extend({
    capturaUrl: z.string().max(LONGITUD_MAXIMA_CAPTURA).nullable(),
    resueltoPorId: esquemaId.nullable(),
    resueltoEn: esquemaFechaIso.nullable(),
    motivoRechazo: z.string().max(200).nullable(),
  }),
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
    configuracion: esquemaConfiguracionDto,
    categoriasPlato: z.array(esquemaCategoriaPlatoDto).min(1).max(MAXIMO_CATEGORIAS),
    platos: z.array(esquemaPlatoCatalogoDto).max(MAXIMO_PLATOS),
    menusDelDia: z.record(esquemaDiaIso, esquemaMenuDiaDb),
    clientes: z.array(esquemaClienteDb).max(MAXIMO_CLIENTES),
    pedidos: z.array(esquemaPedidoDb).max(MAXIMO_PEDIDOS),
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
    if (new Set(db.categoriasPlato.map(({ id }) => id)).size !== db.categoriasPlato.length) {
      contexto.addIssue({ code: "custom", path: ["categoriasPlato"], message: "Duplicados" });
    }
    const idsCategorias = new Set(db.categoriasPlato.map(({ id }) => id));
    if (db.platos.some(({ categoria }) => !idsCategorias.has(categoria))) {
      contexto.addIssue({ code: "custom", path: ["platos"], message: "Categoría inexistente" });
    }
    const idsPlatos = new Set(db.platos.map(({ id }) => id));
    const codigosPlatos = new Set(db.platos.map(({ codigo }) => codigo));
    if (idsPlatos.size !== db.platos.length || codigosPlatos.size !== db.platos.length) {
      contexto.addIssue({ code: "custom", path: ["platos"], message: "Duplicados" });
    }
    const idsPedidos = new Set(db.pedidos.map(({ id }) => id));
    const codigosPedidos = new Set(db.pedidos.map(({ codigo }) => codigo));
    if (idsPedidos.size !== db.pedidos.length || codigosPedidos.size !== db.pedidos.length) {
      contexto.addIssue({ code: "custom", path: ["pedidos"], message: "Duplicados" });
    }
    if (new Set(db.clientes.map(({ id }) => id)).size !== db.clientes.length) {
      contexto.addIssue({ code: "custom", path: ["clientes"], message: "Duplicados" });
    }
  });

export type UsuarioEquipoDb = z.infer<typeof esquemaUsuarioEquipoDb>;
export type PedidoDb = z.infer<typeof esquemaPedidoDb>;
export type ClienteDb = z.infer<typeof esquemaClienteDb>;
export type MenuDiaDb = z.infer<typeof esquemaMenuDiaDb>;
export type SesionDb = z.infer<typeof esquemaSesionDb>;
export type IntentoIngresoDb = z.infer<typeof esquemaIntentoIngresoDb>;
export type Db = z.infer<typeof esquemaDb>;

const almacen = crearAlmacenamientoValidado(CLAVE_DB, esquemaDb);

let estado: Db | null = null;

function iniciar(): Db {
  const persistida = almacen.leer();
  if (persistida) {
    const candidata = renovarDiaDemo(persistida);
    if (candidata === persistida) return persistida;
    const renovada = esquemaDb.safeParse(candidata);
    if (!renovada.success) return persistida;
    almacen.guardar(renovada.data);
    return renovada.data;
  }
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
