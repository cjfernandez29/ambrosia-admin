import type { Pagina } from "@/shared/utils/pagination";
import type { CategoriaPlato, DatosPlato, PlatoCatalogo } from "../../dominio/plato";
import type { RepositorioCategoriasPlato } from "../../dominio/repositorio-categorias-plato";
import type { RepositorioPlatos } from "../../dominio/repositorio-platos";

export function crearPlatoDePrueba(cambios: Partial<PlatoCatalogo> = {}): PlatoCatalogo {
  return {
    id: "plato-1",
    codigo: "PLA001",
    nombre: "Seco de pollo",
    categoria: "plato",
    servicio: "almuerzo",
    cantidadBase: 100,
    unidad: "g",
    precioCentimos: 690,
    porcionFija: null,
    totales: {
      kcal: 140,
      proteinaG: 15,
      carbohidratosG: 8,
      grasaG: 4,
      proteinaKcal: 60,
      carbohidratosKcal: 32,
      grasaKcal: 36,
    },
    ...cambios,
  };
}

export const DATOS_PLATO_VALIDOS: DatosPlato = {
  nombre: "Ají de gallina",
  servicio: "almuerzo",
  categoria: "plato",
  precioCentimos: 790,
  porcionFija: null,
  proteinaG: 12.5,
  carbohidratosG: 6,
  grasaG: 7,
};

export const CATEGORIAS_DE_PRUEBA: CategoriaPlato[] = [
  { id: "plato", nombre: "Menú", unidad: "g", base: true },
  { id: "carbohidrato", nombre: "Carbohidratos", unidad: "g", base: true },
  { id: "ensalada", nombre: "Ensaladas", unidad: "g", base: true },
  { id: "bebida", nombre: "Bebidas", unidad: "ml", base: true },
];

export interface RepositorioPlatosFake extends RepositorioPlatos {
  llamadas: string[];
  platos: PlatoCatalogo[];
}

export function crearRepositorioPlatosFake(
  platos: PlatoCatalogo[] = [crearPlatoDePrueba()],
): RepositorioPlatosFake {
  const fake: RepositorioPlatosFake = {
    llamadas: [],
    platos,
    async listar(filtro): Promise<Pagina<PlatoCatalogo>> {
      fake.llamadas.push("listar");
      return { items: fake.platos, total: fake.platos.length, pagina: filtro.pagina, tamano: 10 };
    },
    async obtener(id) {
      fake.llamadas.push("obtener");
      const plato = fake.platos.find((candidato) => candidato.id === id);
      if (!plato) throw new Error("no existe");
      return plato;
    },
    async siguienteCodigo() {
      fake.llamadas.push("siguienteCodigo");
      return "PLA099";
    },
    async crear(datos) {
      fake.llamadas.push("crear");
      return crearPlatoDePrueba({ id: "plato-nuevo", codigo: "PLA099", nombre: datos.nombre });
    },
    async editar(id, datos) {
      fake.llamadas.push("editar");
      return crearPlatoDePrueba({ id, nombre: datos.nombre });
    },
    async eliminar(id) {
      fake.llamadas.push("eliminar");
      fake.platos = fake.platos.filter((plato) => plato.id !== id);
    },
  };
  return fake;
}

export interface RepositorioCategoriasPlatoFake extends RepositorioCategoriasPlato {
  llamadas: string[];
  categorias: CategoriaPlato[];
}

export function crearRepositorioCategoriasPlatoFake(
  categorias: CategoriaPlato[] = [...CATEGORIAS_DE_PRUEBA],
): RepositorioCategoriasPlatoFake {
  const fake: RepositorioCategoriasPlatoFake = {
    llamadas: [],
    categorias,
    async listar() {
      fake.llamadas.push("listar");
      return fake.categorias;
    },
    async crear(datos) {
      fake.llamadas.push("crear");
      const categoria: CategoriaPlato = {
        id: datos.nombre.toLowerCase(),
        nombre: datos.nombre,
        unidad: datos.unidad,
        base: false,
      };
      fake.categorias = [...fake.categorias, categoria];
      return categoria;
    },
    async editar(id, datos) {
      fake.llamadas.push("editar");
      const actual = fake.categorias.find((categoria) => categoria.id === id);
      if (!actual) throw new Error("no existe");
      const categoria: CategoriaPlato = { ...actual, nombre: datos.nombre, unidad: datos.unidad };
      fake.categorias = fake.categorias.map((candidata) =>
        candidata.id === id ? categoria : candidata,
      );
      return categoria;
    },
    async eliminar(id) {
      fake.llamadas.push("eliminar");
      fake.categorias = fake.categorias.filter((categoria) => categoria.id !== id);
    },
  };
  return fake;
}
