import { esquemaConsultaProduccionDto, type ProduccionDelDiaDto } from "@/api";
import { calcularComponentes, esPedidoDeProduccion, estaPreparado } from "../calculos/produccion";
import { leerDb } from "../db";
import { exigirRol } from "../reglas/permisos";
import { paginar, validarEntrada } from "../utils";
import { diaDe } from "./pedidos";

const ROLES = ["administrador", "cocinero"] as const;

export const handlerProduccion = {
  obtener(entrada: unknown): ProduccionDelDiaDto {
    const db = leerDb();
    exigirRol(db, ROLES);
    const consulta = validarEntrada(esquemaConsultaProduccionDto, entrada ?? {});
    const dia = diaDe(consulta.dia);
    const delDia = db.pedidos.filter(
      (pedido) => pedido.dia === dia && esPedidoDeProduccion(pedido),
    );
    const componentes = calcularComponentes(delDia).filter(
      (componente) => !consulta.tipo || componente.tipo === consulta.tipo,
    );
    return {
      dia,
      porcionesAPreparar: delDia.length,
      porcionesPreparadas: delDia.filter(estaPreparado).length,
      componentes: paginar(componentes, consulta.pagina, consulta.tamano),
    };
  },
};
