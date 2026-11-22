import type { EstadoPedidoDto, EtapaPedidoDto, PedidoAdminDto } from "@/api";

type DatosEtapa = Pick<PedidoAdminDto, "estado" | "listoEnCocinaEn"> & {
  pago: Pick<PedidoAdminDto["pago"], "estado">;
};

export function calcularEtapa(pedido: DatosEtapa): EtapaPedidoDto {
  switch (pedido.estado) {
    case "recibido":
      if (pedido.pago.estado === "confirmado") return "por_preparar";
      return pedido.pago.estado === "rechazado" ? "pago_rechazado" : "pago_por_confirmar";
    case "en_cocina":
      return pedido.listoEnCocinaEn ? "listo_para_entregar" : "en_cocina";
    case "listo_para_recoger":
      return "listo_para_entregar";
    case "en_camino":
      return "en_camino";
    case "entregado":
      return "entregado";
  }
}

type DatosTransicion = Pick<PedidoAdminDto, "estado" | "tipoEntrega"> & {
  pago: Pick<PedidoAdminDto["pago"], "estado">;
};

export function siguientesEstados(pedido: DatosTransicion): EstadoPedidoDto[] {
  switch (pedido.estado) {
    case "recibido":
      return pedido.pago.estado === "confirmado" ? ["en_cocina"] : [];
    case "en_cocina":
      return pedido.tipoEntrega === "recojo" ? ["listo_para_recoger"] : [];
    case "listo_para_recoger":
      return ["entregado"];
    case "en_camino":
      return ["entregado"];
    case "entregado":
      return [];
  }
}

export function puedeCambiarA(pedido: DatosTransicion, destino: EstadoPedidoDto): boolean {
  return siguientesEstados(pedido).includes(destino);
}
