import { env } from "../../config/env";
import { crearReportadorBeacon } from "./reportador-beacon";
import type { ReportadorMetricas } from "./reportador-metricas";

export function crearReportadorMetricas(): ReportadorMetricas {
  return crearReportadorBeacon(env.urlMetricas);
}
