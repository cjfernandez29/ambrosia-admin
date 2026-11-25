import {
  crearErrorApi,
  esquemaAgregarPlatoMenuDto,
  esquemaCambiarDisponibilidadDto,
  esquemaConsultaMenuDelDiaDto,
  esquemaDiaIso,
  esquemaId,
  esquemaSeccionMenuIdDto,
  type CategoriaPlatoDto,
  type MenuDelDiaAdminDto,
} from "@/api";
import { claveDiaLima } from "@/shared/utils/dates";
import { escribirDb, leerDb, type Db, type MenuDiaDb } from "../db";
import { exigirRol } from "../reglas/permisos";
import { infoSeccionMenu } from "../reglas/secciones-menu";
import { ahora, validarEntrada } from "../utils";

const ROLES = ["administrador"] as const;

type EntradasSeccion = NonNullable<MenuDiaDb[string]>;

function diaDe(dia: string | undefined): string {
  return dia ?? claveDiaLima(ahora());
}

function entradasDe(db: Db, dia: string, seccion: string): EntradasSeccion {
  return db.menusDelDia[dia]?.[seccion] ?? [];
}

function buscarSeccion(db: Db, seccion: unknown): CategoriaPlatoDto {
  const id = validarEntrada(esquemaSeccionMenuIdDto, seccion);
  const categoria = db.categoriasPlato.find((candidata) => candidata.id === id);
  if (!categoria) throw crearErrorApi("NO_ENCONTRADO", "La sección del menú no existe.");
  return categoria;
}

function aDto(db: Db, dia: string): MenuDelDiaAdminDto {
  return {
    dia,
    secciones: db.categoriasPlato.map((categoria) => ({
      id: categoria.id,
      ...infoSeccionMenu(categoria),
      categoria: categoria.id,
      unidad: categoria.unidad,
      platos: entradasDe(db, dia, categoria.id).flatMap(({ platoId, activo }) => {
        const plato = db.platos.find(({ id: candidato }) => candidato === platoId);
        return plato
          ? [
              {
                platoId,
                nombre: plato.nombre,
                kcal: plato.totales.kcal,
                precioCentimos: plato.precioCentimos,
                porcionFija: plato.porcionFija,
                activo,
              },
            ]
          : [];
      }),
    })),
  };
}

function guardar(dia: string, seccion: string, entradas: EntradasSeccion) {
  return escribirDb((actual) => ({
    ...actual,
    menusDelDia: {
      ...actual.menusDelDia,
      [dia]: { ...(actual.menusDelDia[dia] ?? {}), [seccion]: entradas },
    },
  }));
}

function exigirEnMenu(db: Db, dia: string, seccion: string, platoId: string) {
  const entradas = entradasDe(db, dia, seccion);
  if (!entradas.some((entrada) => entrada.platoId === platoId)) {
    throw crearErrorApi("NO_ENCONTRADO", "El plato no está en esta sección del menú.");
  }
  return entradas;
}

export const handlerMenuDelDia = {
  obtener(entrada: unknown): MenuDelDiaAdminDto {
    const db = leerDb();
    exigirRol(db, ROLES);
    const { dia } = validarEntrada(esquemaConsultaMenuDelDiaDto, entrada ?? {});
    return aDto(db, diaDe(dia));
  },

  agregarPlato(seccion: unknown, entrada: unknown): MenuDelDiaAdminDto {
    exigirRol(leerDb(), ROLES);
    const db = leerDb();
    const { id } = buscarSeccion(db, seccion);
    const { platoId, dia: diaEntrada } = validarEntrada(esquemaAgregarPlatoMenuDto, entrada);
    const dia = diaDe(diaEntrada);
    const plato = db.platos.find(({ id: candidato }) => candidato === platoId);
    if (!plato) throw crearErrorApi("NO_ENCONTRADO", "El plato no existe en el catálogo.");
    if (plato.categoria !== id) {
      throw crearErrorApi("REGLA_NEGOCIO", "El plato no es de la categoría de esta sección.");
    }
    const entradas = entradasDe(db, dia, id);
    if (entradas.some((existente) => existente.platoId === platoId)) {
      throw crearErrorApi("CONFLICTO", "El plato ya está en esta sección.");
    }
    return aDto(guardar(dia, id, [...entradas, { platoId, activo: true }]), dia);
  },

  quitarPlato(seccion: unknown, platoId: unknown, diaEntrada?: unknown): MenuDelDiaAdminDto {
    exigirRol(leerDb(), ROLES);
    const db = leerDb();
    const { id } = buscarSeccion(db, seccion);
    const idPlato = validarEntrada(esquemaId, platoId);
    const dia = diaDe(validarEntrada(esquemaDiaIso.optional(), diaEntrada));
    const entradas = exigirEnMenu(db, dia, id, idPlato);
    return aDto(
      guardar(
        dia,
        id,
        entradas.filter((entrada) => entrada.platoId !== idPlato),
      ),
      dia,
    );
  },

  cambiarDisponibilidad(seccion: unknown, platoId: unknown, entrada: unknown): MenuDelDiaAdminDto {
    exigirRol(leerDb(), ROLES);
    const db = leerDb();
    const { id } = buscarSeccion(db, seccion);
    const idPlato = validarEntrada(esquemaId, platoId);
    const { activo, dia: diaEntrada } = validarEntrada(esquemaCambiarDisponibilidadDto, entrada);
    const dia = diaDe(diaEntrada);
    const entradas = exigirEnMenu(db, dia, id, idPlato);
    return aDto(
      guardar(
        dia,
        id,
        entradas.map((existente) =>
          existente.platoId === idPlato ? { ...existente, activo } : existente,
        ),
      ),
      dia,
    );
  },
};
