import {
  crearErrorApi,
  esquemaConsultaPlatosDto,
  esquemaGuardarPlatoDto,
  esquemaId,
  esquemaPrevisualizarPlatoDto,
  type PaginaDto,
  type PlatoCatalogoDto,
  type PreviaPlatoDto,
} from "@/api";
import {
  calcularComponente,
  calcularPorcionEnGramos,
  calcularTotales,
  construirPlatoCatalogo,
  siguienteCodigoPlato,
} from "../calculos/plato";
import { escribirDb, leerDb, type Db } from "../db";
import { exigirRol } from "../reglas/permisos";
import { generarId, normalizarTexto, paginar, validarEntrada } from "../utils";

const ROLES = ["administrador"] as const;
const MENSAJE_NOMBRE_REPETIDO = "Ya existe un plato con ese nombre en la categoría.";

function buscarPlato(db: Db, id: unknown): PlatoCatalogoDto {
  const idValido = validarEntrada(esquemaId, id);
  const plato = db.platos.find((candidato) => candidato.id === idValido);
  if (!plato) throw crearErrorApi("NO_ENCONTRADO", "El plato no existe.");
  return plato;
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

  crear(entrada: unknown): PlatoCatalogoDto {
    exigirRol(leerDb(), ROLES);
    const datos = validarEntrada(esquemaGuardarPlatoDto, entrada);
    const db = leerDb();
    exigirNombreLibre(db, datos.nombre, datos.categoria);
    const plato = construirPlatoCatalogo(
      generarId("plato"),
      siguienteCodigoPlato(db.platos.map(({ codigo }) => codigo)),
      datos,
    );
    escribirDb((actual) => ({ ...actual, platos: [...actual.platos, plato] }));
    return plato;
  },

  editar(id: unknown, entrada: unknown): PlatoCatalogoDto {
    exigirRol(leerDb(), ROLES);
    const datos = validarEntrada(esquemaGuardarPlatoDto, entrada);
    const db = leerDb();
    const existente = buscarPlato(db, id);
    exigirNombreLibre(db, datos.nombre, datos.categoria, existente.id);
    const plato = construirPlatoCatalogo(existente.id, existente.codigo, datos);
    escribirDb((actual) => ({
      ...actual,
      platos: actual.platos.map((candidato) => (candidato.id === plato.id ? plato : candidato)),
    }));
    return plato;
  },

  previsualizar(entrada: unknown): PreviaPlatoDto {
    exigirRol(leerDb(), ROLES);
    const datos = validarEntrada(esquemaPrevisualizarPlatoDto, entrada);
    const componentes = datos.componentes.map(calcularComponente);
    return {
      componentes,
      totales: calcularTotales(componentes),
      porcion: calcularPorcionEnGramos(componentes, datos.kcalCliente, datos.kcalBebida),
    };
  },
};
