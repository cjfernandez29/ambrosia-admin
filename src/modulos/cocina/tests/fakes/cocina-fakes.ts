import type { Etiqueta, PedidoCocina } from "../../dominio/pedido-cocina";
import type { RepositorioCocina } from "../../dominio/repositorio-cocina";
import type { ServicioImpresion } from "../../dominio/servicio-impresion";

export function crearPedidoCocinaDePrueba(cambios: Partial<PedidoCocina> = {}): PedidoCocina {
  return {
    id: "pedido-1",
    codigo: "AM-0001",
    franja: "12:00 – 12:30",
    tipoEntrega: "delivery",
    cliente: "Ana Prueba",
    alergias: [],
    nota: null,
    plato: { nombre: "Seco de pollo", gramos: 250 },
    carbohidrato: { nombre: "Arroz blanco", gramos: 100 },
    bebida: null,
    ensalada: null,
    cubiertos: true,
    etapa: "por_preparar",
    ...cambios,
  };
}

export interface RepositorioCocinaFake extends RepositorioCocina {
  llamadas: string[];
}

export function crearRepositorioCocinaFake(
  pedidos: PedidoCocina[] = [crearPedidoCocinaDePrueba()],
): RepositorioCocinaFake {
  const fake: RepositorioCocinaFake = {
    llamadas: [],
    async pedidos() {
      fake.llamadas.push("pedidos");
      return pedidos;
    },
    async empezar(id) {
      fake.llamadas.push(`empezar:${id}`);
      return crearPedidoCocinaDePrueba({ id, etapa: "en_cocina" });
    },
    async marcarListo(id) {
      fake.llamadas.push(`listo:${id}`);
      return crearPedidoCocinaDePrueba({ id, etapa: "listo_para_entregar" });
    },
    async etiqueta(id): Promise<Etiqueta> {
      fake.llamadas.push(`etiqueta:${id}`);
      return {
        ...crearPedidoCocinaDePrueba({ id }),
        direccion: "Av. Balta 1",
        referencia: "Grifo",
      };
    },
  };
  return fake;
}

export function crearServicioImpresionFake(): ServicioImpresion & { veces: number } {
  const fake = {
    veces: 0,
    imprimir() {
      fake.veces += 1;
    },
  };
  return fake;
}
