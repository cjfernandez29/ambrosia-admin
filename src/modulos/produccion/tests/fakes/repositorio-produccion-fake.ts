import type { ProduccionDelDia } from "../../dominio/produccion";
import type { RepositorioProduccion } from "../../dominio/repositorio-produccion";

export function crearProduccionDePrueba(cambios: Partial<ProduccionDelDia> = {}): ProduccionDelDia {
  return {
    dia: "2026-11-21",
    porcionesAPreparar: 4,
    porcionesPreparadas: 1,
    platosDelDia: ["Seco de pollo"],
    componentes: {
      items: [
        {
          tipo: "plato",
          nombre: "Seco de pollo",
          porciones: 4,
          gramosTotales: 980,
          gramosPendientes: 735,
        },
      ],
      total: 1,
      pagina: 1,
      tamano: 10,
    },
    ...cambios,
  };
}

export interface RepositorioProduccionFake extends RepositorioProduccion {
  llamadas: string[];
}

export function crearRepositorioProduccionFake(): RepositorioProduccionFake {
  const fake: RepositorioProduccionFake = {
    llamadas: [],
    async obtener(filtro) {
      fake.llamadas.push(`obtener:${filtro.plato ?? "todos"}:${filtro.pagina}`);
      return crearProduccionDePrueba();
    },
  };
  return fake;
}
