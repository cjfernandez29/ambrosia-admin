import type { PagoPendiente } from "../../dominio/pago";
import type { RepositorioPagos } from "../../dominio/repositorio-pagos";

export function crearPagoPendienteDePrueba(cambios: Partial<PagoPendiente> = {}): PagoPendiente {
  return {
    pedidoId: "pedido-1",
    codigo: "AM-0001",
    hora: "2026-11-21T10:00:00-05:00",
    cliente: "Ana Prueba",
    plato: "Seco de pollo",
    metodo: "yape",
    montoCentimos: 1790,
    numeroOperacion: null,
    capturaUrl: null,
    ...cambios,
  };
}

export interface RepositorioPagosFake extends RepositorioPagos {
  llamadas: string[];
}

export function crearRepositorioPagosFake(): RepositorioPagosFake {
  const fake: RepositorioPagosFake = {
    llamadas: [],
    async pendientes() {
      fake.llamadas.push("pendientes");
      return [crearPagoPendienteDePrueba()];
    },
    async confirmar(id) {
      fake.llamadas.push(`confirmar:${id}`);
      return { pedidoId: id, codigo: "AM-0001", estado: "confirmado" };
    },
    async rechazar(id, motivo) {
      fake.llamadas.push(`rechazar:${id}:${motivo ?? ""}`);
      return { pedidoId: id, codigo: "AM-0001", estado: "rechazado" };
    },
    async confirmados(filtro) {
      fake.llamadas.push(`confirmados:${filtro.dia}:${filtro.pagina}`);
      return { items: [], total: 0, pagina: filtro.pagina, tamano: 10 };
    },
  };
  return fake;
}
