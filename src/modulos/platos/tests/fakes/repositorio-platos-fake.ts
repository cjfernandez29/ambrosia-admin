import type { Pagina } from "@/shared/utils/pagination";
import type { DatosPlato, DatosPrevia, PlatoCatalogo, PreviaPlato } from "../../dominio/plato";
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
    precioCentimos: 1790,
    ingredientes: ["Pollo"],
    alergenos: [],
    componentes: [
      {
        nombre: "Pollo",
        gramos: 100,
        kcalPor100g: 190,
        proteinaPor100g: 27,
        carbohidratosPor100g: 0,
        grasaPor100g: 9,
        kcal: 190,
        proteinaG: 27,
        carbohidratosG: 0,
        grasaG: 9,
      },
    ],
    intercambios: [],
    totales: { kcal: 190, proteinaG: 27, carbohidratosG: 0, grasaG: 9 },
    ...cambios,
  };
}

export const DATOS_PLATO_VALIDOS: DatosPlato = {
  nombre: "Ají de gallina",
  categoria: "plato",
  precioCentimos: 1890,
  ingredientes: ["Gallina"],
  alergenos: ["Lácteos"],
  componentes: [
    {
      nombre: "Gallina",
      gramos: 120,
      kcalPor100g: 180,
      proteinaPor100g: 25,
      carbohidratosPor100g: 0,
      grasaPor100g: 8,
    },
  ],
  intercambios: [],
};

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
    async crear(datos) {
      fake.llamadas.push("crear");
      return crearPlatoDePrueba({ id: "plato-nuevo", codigo: "PLA099", nombre: datos.nombre });
    },
    async editar(id, datos) {
      fake.llamadas.push("editar");
      return crearPlatoDePrueba({ id, nombre: datos.nombre });
    },
    async previsualizar(datos: DatosPrevia): Promise<PreviaPlato> {
      fake.llamadas.push("previsualizar");
      return {
        componentes: [],
        totales: { kcal: 0, proteinaG: 0, carbohidratosG: 0, grasaG: 0 },
        porcion: {
          kcalCliente: datos.kcalCliente,
          kcalBebida: datos.kcalBebida,
          componentes: datos.componentes.map(({ nombre, gramos }) => ({ nombre, gramos })),
        },
      };
    },
  };
  return fake;
}
