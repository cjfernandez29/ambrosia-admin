import {
  crearErrorApi,
  esquemaConsultaPlatosDto,
  esquemaGuardarPlatoDto,
  esquemaId,
  type CategoriaPlatoDto,
  type PaginaDto,
  type PlatoCatalogoDto,
  type SiguienteCodigoPlatoDto,
} from "@/api";
import { claveDiaLima } from "@/shared/utils/dates";
import { construirPlatoCatalogo, siguienteCodigoPlato } from "../calculos/plato";
import { escribirDb, leerDb, type Db } from "../db";
import { exigirRol } from "../reglas/permisos";
import { ahora, generarId, normalizarTexto, paginar, validarEntrada } from "../utils";

const ROLES = ["administrador"] as const;
const MENSAJE_NOMBRE_REPETIDO = "Ya existe un plato con ese nombre en la categoría.";
const MENSAJE_CATEGORIA_INEXISTENTE = "La categoría no existe.";
const MENSAJE_EN_MENU = "El plato está en el menú del día. Quítalo del menú antes de eliminarlo.";

function estaEnMenuVigente(db: Db, platoId: string): boolean {
  const hoy = claveDiaLima(ahora());
  return Object.entries(db.menusDelDia).some(
    ([dia, secciones]) =>
      dia >= hoy &&
      Object.values(secciones).some((entradas) =>
        (entradas ?? []).some((entrada) => entrada.platoId === platoId),
      ),
  );
}

function buscarPlato(db: Db, id: unknown): PlatoCatalogoDto {
  const idValido = validarEntrada(esquemaId, id);
  const plato = db.platos.find((candidato) => candidato.id === idValido);
  if (!plato) throw crearErrorApi("NO_ENCONTRADO", "El plato no existe.");
  return plato;
}

function buscarCategoria(db: Db, id: string): CategoriaPlatoDto {
  const categoria = db.categoriasPlato.find((candidata) => candidata.id === id);
  if (!categoria) {
    throw crearErrorApi("REGLA_NEGOCIO", MENSAJE_CATEGORIA_INEXISTENTE, {
      categoria: MENSAJE_CATEGORIA_INEXISTENTE,
    });
  }
  return categoria;
}

function exigirNombreLibre(db: Db, nombre: string, categoria: string, ignorarId?: string): void {
  const normalizado = normalizarTexto(nombre);
  const repetido = db.platos.some(
    (plato) =>
      plato.id !== ignorarId &&
      plato.categoria === categoria &&
      normalizarTexto(plato.nombre) === normalizado,
  );
  if (repetido) {
    throw crearErrorApi("CONFLICTO", MENSAJE_NOMBRE_REPETIDO, { nombre: MENSAJE_NOMBRE_REPETIDO });
  }
}

export const handlerPlatos = {
  listar(entrada: unknown): PaginaDto<PlatoCatalogoDto> {
    const db = leerDb();
    exigirRol(db, ROLES);
    const consulta = validarEntrada(esquemaConsultaPlatosDto, entrada ?? {});
    const texto = normalizarTexto(consulta.q ?? "");
    const filtrados = db.platos
      .filter((plato) => !consulta.categoria || plato.categoria === consulta.categoria)
      .filter(
        (plato) =>
          !texto ||
          normalizarTexto(plato.nombre).includes(texto) ||
          plato.codigo.toLowerCase().includes(texto),
      )
      .sort((a, b) => a.codigo.localeCompare(b.codigo));
    return paginar(filtrados, consulta.pagina, consulta.tamano);
  },

  obtener(id: unknown): PlatoCatalogoDto {
    const db = leerDb();
    exigirRol(db, ROLES);
    return buscarPlato(db, id);
  },

  siguienteCodigo(): SiguienteCodigoPlatoDto {
    const db = leerDb();
    exigirRol(db, ROLES);
    return { codigo: siguienteCodigoPlato(db.platos.map(({ codigo }) => codigo)) };
  },

  crear(entrada: unknown): PlatoCatalogoDto {
    exigirRol(leerDb(), ROLES);
    const datos = validarEntrada(esquemaGuardarPlatoDto, entrada);
    const db = leerDb();
    const categoria = buscarCategoria(db, datos.categoria);
    exigirNombreLibre(db, datos.nombre, datos.categoria);
    const plato = construirPlatoCatalogo(
      generarId("plato"),
      siguienteCodigoPlato(db.platos.map(({ codigo }) => codigo)),
      datos,
      categoria.unidad,
    );
    escribirDb((actual) => ({ ...actual, platos: [...actual.platos, plato] }));
    return plato;
  },

  editar(id: unknown, entrada: unknown): PlatoCatalogoDto {
    exigirRol(leerDb(), ROLES);
    const datos = validarEntrada(esquemaGuardarPlatoDto, entrada);
    const db = leerDb();
    const existente = buscarPlato(db, id);
    const categoria = buscarCategoria(db, datos.categoria);
    exigirNombreLibre(db, datos.nombre, datos.categoria, existente.id);
    const plato = construirPlatoCatalogo(existente.id, existente.codigo, datos, categoria.unidad);
    escribirDb((actual) => ({
      ...actual,
      platos: actual.platos.map((candidato) => (candidato.id === plato.id ? plato : candidato)),
    }));
    return plato;
  },

  eliminar(id: unknown): void {
    exigirRol(leerDb(), ROLES);
    const db = leerDb();
    const plato = buscarPlato(db, id);
    if (estaEnMenuVigente(db, plato.id)) throw crearErrorApi("CONFLICTO", MENSAJE_EN_MENU);
    escribirDb((actual) => ({
      ...actual,
      platos: actual.platos.filter((candidato) => candidato.id !== plato.id),
    }));
  },
};
