import {
  MAXIMO_CATEGORIAS,
  crearErrorApi,
  esquemaCrearCategoriaPlatoDto,
  esquemaEditarCategoriaPlatoDto,
  esquemaIdCategoriaPlatoDto,
  type CategoriaPlatoDto,
} from "@/api";
import { escribirDb, leerDb, type Db } from "../db";
import { exigirRol } from "../reglas/permisos";
import { normalizarTexto, validarEntrada } from "../utils";

const ROLES = ["administrador"] as const;
const MENSAJE_REPETIDA = "Ya existe una categoría con ese nombre.";
const MENSAJE_UNIDAD_FIJA = "La unidad no se puede cambiar en categorías base o con platos.";

function buscarCategoria(db: Db, id: unknown): CategoriaPlatoDto {
  const idValido = validarEntrada(esquemaIdCategoriaPlatoDto, id);
  const categoria = db.categoriasPlato.find((candidata) => candidata.id === idValido);
  if (!categoria) throw crearErrorApi("NO_ENCONTRADO", "La categoría no existe.");
  return categoria;
}

function tienePlatos(db: Db, id: string): boolean {
  return db.platos.some((plato) => plato.categoria === id);
}

export function slugCategoria(nombre: string): string {
  return normalizarTexto(nombre)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

export const handlerCategoriasPlato = {
  listar(): CategoriaPlatoDto[] {
    const db = leerDb();
    exigirRol(db, ROLES);
    return db.categoriasPlato;
  },

  crear(entrada: unknown): CategoriaPlatoDto {
    exigirRol(leerDb(), ROLES);
    const datos = validarEntrada(esquemaCrearCategoriaPlatoDto, entrada);
    const id = slugCategoria(datos.nombre);
    if (!id) {
      throw crearErrorApi("VALIDACION", "Escribe un nombre válido.", {
        nombre: "Escribe un nombre válido.",
      });
    }
    const db = leerDb();
    const repetida = db.categoriasPlato.some(
      (categoria) =>
        categoria.id === id || normalizarTexto(categoria.nombre) === normalizarTexto(datos.nombre),
    );
    if (repetida) throw crearErrorApi("CONFLICTO", MENSAJE_REPETIDA, { nombre: MENSAJE_REPETIDA });
    if (db.categoriasPlato.length >= MAXIMO_CATEGORIAS) {
      throw crearErrorApi("REGLA_NEGOCIO", "Llegaste al máximo de categorías.");
    }
    const categoria: CategoriaPlatoDto = {
      id,
      nombre: datos.nombre,
      unidad: datos.unidad,
      base: false,
    };
    escribirDb((actual) => ({
      ...actual,
      categoriasPlato: [...actual.categoriasPlato, categoria],
    }));
    return categoria;
  },

  editar(id: unknown, entrada: unknown): CategoriaPlatoDto {
    exigirRol(leerDb(), ROLES);
    const datos = validarEntrada(esquemaEditarCategoriaPlatoDto, entrada);
    const db = leerDb();
    const existente = buscarCategoria(db, id);
    const repetida = db.categoriasPlato.some(
      (categoria) =>
        categoria.id !== existente.id &&
        normalizarTexto(categoria.nombre) === normalizarTexto(datos.nombre),
    );
    if (repetida) throw crearErrorApi("CONFLICTO", MENSAJE_REPETIDA, { nombre: MENSAJE_REPETIDA });
    if (datos.unidad !== existente.unidad && (existente.base || tienePlatos(db, existente.id))) {
      throw crearErrorApi("REGLA_NEGOCIO", MENSAJE_UNIDAD_FIJA, { unidad: MENSAJE_UNIDAD_FIJA });
    }
    const categoria: CategoriaPlatoDto = {
      ...existente,
      nombre: datos.nombre,
      unidad: datos.unidad,
    };
    escribirDb((actual) => ({
      ...actual,
      categoriasPlato: actual.categoriasPlato.map((candidata) =>
        candidata.id === categoria.id ? categoria : candidata,
      ),
    }));
    return categoria;
  },

  eliminar(id: unknown): void {
    exigirRol(leerDb(), ROLES);
    const db = leerDb();
    const categoria = buscarCategoria(db, id);
    if (categoria.base) {
      throw crearErrorApi("REGLA_NEGOCIO", "Las categorías base no se pueden eliminar.");
    }
    if (tienePlatos(db, categoria.id)) {
      throw crearErrorApi(
        "CONFLICTO",
        "La categoría tiene platos. Elimínalos o muévelos antes de borrarla.",
      );
    }
    escribirDb((actual) => ({
      ...actual,
      categoriasPlato: actual.categoriasPlato.filter((candidata) => candidata.id !== categoria.id),
      menusDelDia: Object.fromEntries(
        Object.entries(actual.menusDelDia).map(([dia, secciones]) => [
          dia,
          Object.fromEntries(
            Object.entries(secciones).filter(([seccion]) => seccion !== categoria.id),
          ),
        ]),
      ),
    }));
  },
};
