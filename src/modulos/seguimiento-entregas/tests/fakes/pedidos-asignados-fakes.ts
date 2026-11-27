import type {
  FiltroPedidosAsignados,
  PedidoAsignado,
  PedidosAsignados,
} from "../../dominio/pedido-asignado";
import type { RepositorioPedidosAsignados } from "../../dominio/repositorio-pedidos-asignados";

export function crearPedidoAsignadoDePrueba(cambios: Partial<PedidoAsignado> = {}): PedidoAsignado {
  return {
    id: "pedido-1",
    codigo: "AM-0001",
    franja: "12:00 – 12:30",
    cliente: "Ana Prueba",
    plato: "Seco de pollo",
    direccion: "Av. Balta 1",
    repartidor: { id: "usuario-repartidor-1", nombre: "Pedro Silva" },
    estado: "en_camino",
    asignadoEn: "2026-11-24T15:00:00.000Z",
    entregadoEn: null,
    ...cambios,
  };
}

export interface RepositorioPedidosAsignadosFake extends RepositorioPedidosAsignados {
  filtros: FiltroPedidosAsignados[];
  paginas: number[];
}

export function crearRepositorioPedidosAsignadosFake(
  respuesta: Partial<PedidosAsignados> = {},
): RepositorioPedidosAsignadosFake {
  const fake: RepositorioPedidosAsignadosFake = {
    filtros: [],
    paginas: [],
    async listar(filtro, pagina) {
      fake.filtros.push(filtro);
      fake.paginas.push(pagina);
      return {
        dia: "2026-11-24",
        enCamino: 1,
        entregados: 0,
        repartidores: [
          { id: "usuario-repartidor-1", nombre: "Pedro Silva", enCamino: 1, entregados: 0 },
        ],
        pedidos: { items: [crearPedidoAsignadoDePrueba()], total: 1, pagina, tamano: 10 },
        ...respuesta,
      };
    },
  };
  return fake;
}
