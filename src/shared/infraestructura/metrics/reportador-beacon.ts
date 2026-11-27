import type { MetricaVital, ReportadorMetricas } from "./reportador-metricas";

export type EnviarBeacon = (url: string, datos: BodyInit) => boolean;

const reportadorInactivo: ReportadorMetricas = { reportar: () => {} };

function enviarConNavegador(url: string, datos: BodyInit): boolean {
  if (typeof navigator === "undefined" || typeof navigator.sendBeacon !== "function") return false;
  return navigator.sendBeacon(url, datos);
}

export function crearReportadorBeacon(
  url: string | undefined,
  enviar: EnviarBeacon = enviarConNavegador,
): ReportadorMetricas {
  if (!url) return reportadorInactivo;
  return {
    reportar(metrica: MetricaVital) {
      const cuerpo = new Blob([JSON.stringify(metrica)], { type: "application/json" });
      // TODO: POST NEXT_PUBLIC_URL_METRICAS cuando el backend publique el endpoint de métricas (SPEC 20).
      enviar(url, cuerpo);
    },
  };
}
