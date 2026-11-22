import {
  SECCIONES_MENU,
  crearErrorApi,
  esquemaAgregarPlatoMenuDto,
  esquemaCambiarDisponibilidadDto,
  esquemaConsultaMenuDelDiaDto,
  esquemaDiaIso,
  esquemaId,
  esquemaSeccionMenuIdDto,
  type MenuDelDiaAdminDto,
  type SeccionMenuIdDto,
} from "@/api";
import { claveDiaLima } from "@/shared/utils/dates";
import { escribirDb, leerDb, type Db, type MenuDiaDb } from "../db";
import { exigirRol } from "../reglas/permisos";
import { INFO_SECCIONES_MENU } from "../reglas/secciones-menu";
import { ahora, validarEntrada } from "../utils";

const ROLES = ["administrador"] as const;

export function menuVacio(): MenuDiaDb {
  return { almuerzos: [], carbohidratos: [], ensaladas: [], bebidas: [] };
}

function diaDe(dia: string | undefined): string {
  return dia ?? claveDiaLima(ahora());
}

function aDto(db: Db, dia: string): MenuDelDiaAdminDto {
  const menu = db.menusDelDia[dia] ?? menuVacio();
  return {
    dia,
    secciones: SECCIONES_MENU.map((id) => ({
      id,
      ...INFO_SECCIONES_MENU[id],
      platos: menu[id].flatMap(({ platoId, activo }) => {
        const plato = db.platos.find(({ id: candidato }) => candidato === platoId);
        return plato
          ? [
              {
                platoId,
                nombre: plato.nombre,
                kcal: plato.totales.kcal,
                precioCentimos: plato.precioCentimos,
                activo,
              },
            ]
          : [];
      }),
    })),
  };
}

function guardar(dia: string, seccion: SeccionMenuIdDto, entradas: MenuDiaDb[SeccionMenuIdDto]) {
  return escribirDb((actual) => ({
    ...actual,
    menusDelDia: {
      ...actual.menusDelDia,
      [dia]: { ...(actual.menusDelDia[dia] ?? menuVacio()), [seccion]: entradas },
    },
  }));
}

function exigirEnMenu(db: Db, dia: string, seccion: SeccionMenuIdDto, platoId: string) {
  const entradas = (db.menusDelDia[dia] ?? menuVacio())[seccion];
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
    const id = validarEntrada(esquemaSeccionMenuIdDto, seccion);
    const { platoId, dia: diaEntrada } = validarEntrada(esquemaAgregarPlatoMenuDto, entrada);
    const db = leerDb();
    const dia = diaDe(diaEntrada);
    const plato = db.platos.find(({ id: candidato }) => candidato === platoId);
    if (!plato) throw crearErrorApi("NO_ENCONTRADO", "El plato no existe en el catálogo.");
    if (plato.categoria !== INFO_SECCIONES_MENU[id].categoria) {
      throw crearErrorApi("REGLA_NEGOCIO", "El plato no es de la categoría de esta sección.");
    }
    const entradas = (db.menusDelDia[dia] ?? menuVacio())[id];
    if (entradas.some((existente) => existente.platoId === platoId)) {
      throw crearErrorApi("CONFLICTO", "El plato ya está en esta sección.");
    }
    return aDto(guardar(dia, id, [...entradas, { platoId, activo: true }]), dia);
  },

  quitarPlato(seccion: unknown, platoId: unknown, diaEntrada?: unknown): MenuDelDiaAdminDto {
    exigirRol(leerDb(), ROLES);
    const id = validarEntrada(esquemaSeccionMenuIdDto, seccion);
    const idPlato = validarEntrada(esquemaId, platoId);
    const dia = diaDe(validarEntrada(esquemaDiaIso.optional(), diaEntrada));
    const db = leerDb();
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
    const id = validarEntrada(esquemaSeccionMenuIdDto, seccion);
    const idPlato = validarEntrada(esquemaId, platoId);
    const { activo, dia: diaEntrada } = validarEntrada(esquemaCambiarDisponibilidadDto, entrada);
    const db = leerDb();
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
