import type { PedidoAdmin } from "../../dominio/pedido";
import type { RepositorioPedidos } from "../../dominio/repositorio-pedidos";

export function crearPedidoDePrueba(cambios: Partial<PedidoAdmin> = {}): PedidoAdmin {
  return {
    id: "pedido-1",
    codigo: "AM-0001",
    dia: "2026-11-21",
    creadoEn: "2026-11-21T09:00:00-05:00",
    cliente: { id: "cliente-1", nombre: "Ana Prueba", telefono: "+51987000000" },
    alergias: [],
    nota: null,
    plato: {
      nombre: "Seco de pollo",
      gramos: 250,
      carbohidrato: { nombre: "Arroz blanco", gramos: 100 },
      bebida: null,
      ensalada: null,
      cubiertos: true,
      extras: [],
    },
    tipoEntrega: "delivery",
    franja: "12:00 – 12:30",
    direccion: "Av. Balta 123",
    referencia: "Frente al grifo",
    repartidor: null,
    pago: {
      metodo: "yape",
      montoCentimos: 1790,
      numeroOperacion: null,
      capturaUrl: null,
      estado: "confirmado",
    },
    estado: "recibido",
    listoEnCocinaEn: null,
    totalCentimos: 1790,
    historialEstados: [{ estado: "recibido", en: "2026-11-21T09:00:00-05:00", usuarioId: null }],
    ...cambios,
  };
}

export interface RepositorioPedidosFake extends RepositorioPedidos {
  llamadas: string[];
}

export function crearRepositorioPedidosFake(
  pedidos: PedidoAdmin[] = [crearPedidoDePrueba()],
): RepositorioPedidosFake {
  const fake: RepositorioPedidosFake = {
    llamadas: [],
    async listar(filtro) {
      fake.llamadas.push(`listar:${filtro.estado}:${filtro.q}:${filtro.pagina}`);
      return { items: pedidos, total: pedidos.length, pagina: filtro.pagina, tamano: 10 };
    },
    async obtener(id) {
      fake.llamadas.push(`obtener:${id}`);
      const pedido = pedidos.find((candidato) => candidato.id === id);
      if (!pedido) throw new Error("no existe");
      return pedido;
    },
    async cambiarEstado(id, estado) {
      fake.llamadas.push(`cambiar:${id}:${estado}`);
      return crearPedidoDePrueba({ id, estado });
    },
    async contadoresPorEtapa() {
      fake.llamadas.push("contadores");
      return { dia: "2026-11-21", total: pedidos.length, porEtapa: [] };
    },
  };
  return fake;
}
