export type CalificacionMetrica = "good" | "needs-improvement" | "poor";

export interface MetricaVital {
  nombre: string;
  valor: number;
  id: string;
  calificacion: CalificacionMetrica;
  ruta: string;
}

export interface ReportadorMetricas {
  reportar(metrica: MetricaVital): void;
}
