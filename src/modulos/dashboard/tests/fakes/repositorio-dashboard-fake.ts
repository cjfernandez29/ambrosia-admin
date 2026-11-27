import type { Contadores, ResumenDia } from "../../dominio/dashboard";
import type { RepositorioDashboard } from "../../dominio/repositorio-dashboard";

export function crearResumenDePrueba(cambios: Partial<ResumenDia> = {}): ResumenDia {
  return {
    dia: "2026-11-21",
    pedidos: 4,
    entregados: 1,
    ventasCentimos: 7000,
    pagosPorConfirmar: 2,
    porEstado: [
      { estado: "pago_por_confirmar", cantidad: 2 },
      { estado: "pago_rechazado", cantidad: 0 },
      { estado: "entregado", cantidad: 1 },
    ],
    porFranja: [
      { franja: "Inmediata", cantidad: 1 },
      { franja: "12:00 – 12:30", cantidad: 3 },
    ],
    platosMasPedidos: [{ plato: "Seco de pollo", cantidad: 3 }],
    contadores: { pagosPorConfirmar: 2, porPreparar: 1, listos: 0 },
    ...cambios,
  };
}

export function crearRepositorioDashboardFake(
  contadores: Contadores = { pagosPorConfirmar: 2 },
): RepositorioDashboard & { llamadas: string[] } {
  const fake = {
    llamadas: [] as string[],
    async resumen() {
      fake.llamadas.push("resumen");
      return crearResumenDePrueba();
    },
    async contadores() {
      fake.llamadas.push("contadores");
      return contadores;
    },
  };
  return fake;
}
