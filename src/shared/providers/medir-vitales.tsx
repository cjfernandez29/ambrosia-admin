"use client";

import { usePathname } from "next/navigation";
import { useReportWebVitals } from "next/web-vitals";
import { crearReportadorMetricas } from "../infraestructura/metrics/fabrica-reportador-metricas";
import type { ReportadorMetricas } from "../infraestructura/metrics/reportador-metricas";

const reportadorPorDefecto = crearReportadorMetricas();

export function MedirVitales({
  reportador = reportadorPorDefecto,
}: {
  reportador?: ReportadorMetricas;
}) {
  const ruta = usePathname();
  useReportWebVitals((metrica) => {
    reportador.reportar({
      nombre: metrica.name,
      valor: metrica.value,
      id: metrica.id,
      calificacion: metrica.rating,
      ruta,
    });
  });
  return null;
}
