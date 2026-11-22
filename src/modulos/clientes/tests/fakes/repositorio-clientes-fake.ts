import type { ClienteFicha, ClienteResumen } from "../../dominio/cliente";
import type { RepositorioClientes } from "../../dominio/repositorio-clientes";

export function crearFichaDePrueba(cambios: Partial<ClienteFicha> = {}): ClienteFicha {
  return {
    id: "cliente-1",
    nombre: "Ana Prueba",
    registradoEn: "2026-10-01T10:00:00-05:00",
    edad: 30,
    imc: 22.5,
    objetivo: "mantener_peso",
    ultimoPedidoEn: null,
    controlHoy: { hecho: false, almuerzoKcal: null },
    sexo: "femenino",
    tallaCm: 165,
    pesoKg: 60,
    comidasPorDia: 4,
    alergias: [],
    noMeGusta: [],
    ...cambios,
  };
}

export interface RepositorioClientesFake extends RepositorioClientes {
  llamadas: string[];
}

export function crearRepositorioClientesFake(): RepositorioClientesFake {
  const fake: RepositorioClientesFake = {
    llamadas: [],
    async listar(filtro) {
      fake.llamadas.push(`listar:${filtro.q ?? ""}:${filtro.pagina}`);
      const cliente: ClienteResumen = crearFichaDePrueba();
      return { items: [cliente], total: 1, pagina: filtro.pagina, tamano: 10 };
    },
    async obtener(id) {
      fake.llamadas.push(`obtener:${id}`);
      return crearFichaDePrueba({ id });
    },
    async historial(id, pagina) {
      fake.llamadas.push(`historial:${id}:${pagina}`);
      return { items: [], total: 0, pagina, tamano: 5 };
    },
    async comentarios(id, pagina) {
      fake.llamadas.push(`comentarios:${id}:${pagina}`);
      return { items: [], total: 0, pagina, tamano: 5 };
    },
  };
  return fake;
}
