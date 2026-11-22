import { PastillaEstado } from "@/shared/componentes";
import type { EtapaPedido } from "../dominio/pedido";
import { textosPedidos } from "./pedidos.textos";

export function PastillaEtapa({ etapa }: { etapa: EtapaPedido }) {
  return <PastillaEstado tono={etapa}>{textosPedidos.etapas[etapa]}</PastillaEstado>;
}
