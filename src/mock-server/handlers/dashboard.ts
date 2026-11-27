import { esquemaConsultaResumenDiaDto, type ContadoresDto, type ResumenDiaDto } from "@/api";
import { calcularResumenDia } from "../calculos/resumen-dia";
import { leerDb, type Db, type UsuarioEquipoDb } from "../db";
import { calcularEtapa } from "../reglas/estados-pedido";
import { exigirRol, exigirSesion } from "../reglas/permisos";
import { validarEntrada } from "../utils";
import { diaDe } from "./pedidos";

function contadoresDe(db: Db, usuario: UsuarioEquipoDb): ContadoresDto {
  const etapas = db.pedidos.map((pedido) => ({ dia: pedido.dia, etapa: calcularEtapa(pedido) }));
  const hoy = diaDe(undefined);
  const delDia = etapas.filter(({ dia }) => dia === hoy);
  const porPreparar = delDia.filter(({ etapa }) => etapa === "por_preparar").length;
  if (usuario.rol === "administrador") {
    return {
      pagosPorConfirmar: etapas.filter(({ etapa }) => etapa === "pago_por_confirmar").length,
      porPreparar,
      listos: delDia.filter(({ etapa }) => etapa === "listo_para_entregar").length,
    };
  }
  return usuario.rol === "cocinero" ? { porPreparar } : {};
}

export const handlerDashboard = {
  resumen(entrada: unknown): ResumenDiaDto {
    const db = leerDb();
    const usuario = exigirRol(db, ["administrador"]);
    const { dia } = validarEntrada(esquemaConsultaResumenDiaDto, entrada ?? {});
    return { ...calcularResumenDia(db, diaDe(dia)), contadores: contadoresDe(db, usuario) };
  },

  contadores(): ContadoresDto {
    const db = leerDb();
    return contadoresDe(db, exigirSesion(db));
  },
};
