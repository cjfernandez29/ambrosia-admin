import type { MisEntregas, PedidoListo } from "../../dominio/entrega";
import type { RepositorioEntregas } from "../../dominio/repositorio-entregas";
import type { RepositorioMisEntregas } from "../../dominio/repositorio-mis-entregas";

export function crearPedidoListoDePrueba(cambios: Partial<PedidoListo> = {}): PedidoListo {
  return {
    id: "pedido-1",
    codigo: "AM-0001",
    franja: "12:00 – 12:30",
    tipoEntrega: "delivery",
    cliente: "Ana Prueba",
    plato: "Seco de pollo",
    direccion: "Av. Balta 1",
    referencia: "Grifo",
    nota: null,
    ...cambios,
  };
}

export interface RepositorioEntregasFake extends RepositorioEntregas {
  llamadas: string[];
}

export function crearRepositorioEntregasFake(): RepositorioEntregasFake {
  const fake: RepositorioEntregasFake = {
    llamadas: [],
    async pedidosListos() {
      fake.llamadas.push("listos");
      return [crearPedidoListoDePrueba()];
    },
    async repartidoresActivos() {
      fake.llamadas.push("repartidores");
      return [{ id: "usuario-repartidor-1", nombre: "Pedro Silva" }];
    },
    async entregaDirecta(id) {
      fake.llamadas.push(`directa:${id}`);
      return { id, codigo: "AM-0001", estado: "entregado" };
    },
    async asignar(id, repartidorId) {
      fake.llamadas.push(`asignar:${id}:${repartidorId}`);
      return { id, codigo: "AM-0001", estado: "en_camino" };
    },
  };
  return fake;
}

export function crearMisEntregasDePrueba(): MisEntregas {
  return {
    dia: "2026-11-21",
    porEntregar: 1,
    entregadosHoy: 0,
    entregas: {
      total: 1,
      pagina: 1,
      tamano: 10,
      items: [
        {
          id: "pedido-1",
          codigo: "AM-0001",
          estado: "en_camino",
          cliente: { nombre: "Ana Prueba", telefono: "+51987000000" },
          plato: "Seco de pollo",
          direccion: "Av. Balta 1",
          referencia: null,
        },
      ],
    },
  };
}

export interface RepositorioMisEntregasFake extends RepositorioMisEntregas {
  llamadas: string[];
}

export function crearRepositorioMisEntregasFake(): RepositorioMisEntregasFake {
  const fake: RepositorioMisEntregasFake = {
    llamadas: [],
    async obtener(pagina) {
      fake.llamadas.push(`obtener:${pagina}`);
      return crearMisEntregasDePrueba();
    },
    async marcarEntregado(id) {
      fake.llamadas.push(`entregado:${id}`);
      return { id, codigo: "AM-0001", estado: "entregado" };
    },
  };
  return fake;
}
