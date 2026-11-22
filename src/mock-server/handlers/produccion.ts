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
    const considerados = consulta.plato
      ? delDia.filter((pedido) => pedido.plato.nombre === consulta.plato)
      : delDia;
    const componentes = calcularComponentes(considerados);
    return {
      dia,
      porcionesAPreparar: considerados.length,
      porcionesPreparadas: considerados.filter(estaPreparado).length,
      platosDelDia: [...new Set(delDia.map((pedido) => pedido.plato.nombre))].sort((a, b) =>
        a.localeCompare(b, "es"),
      ),
      componentes: paginar(componentes, consulta.pagina, consulta.tamano),
    };
  },
};
