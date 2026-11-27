import { describe, expect, it, vi } from "vitest";
import { crearReportadorBeacon } from "@/shared/infraestructura/metrics/reportador-beacon";
import type { EnviarBeacon } from "@/shared/infraestructura/metrics/reportador-beacon";
import type { MetricaVital } from "@/shared/infraestructura/metrics/reportador-metricas";

const metrica: MetricaVital = {
  nombre: "LCP",
  valor: 1800,
  id: "v1",
  calificacion: "good",
  ruta: "/cocina",
};

describe("crearReportadorBeacon", () => {
  it("sin URL no envía nada", () => {
    const enviar = vi.fn<EnviarBeacon>(() => true);
    crearReportadorBeacon(undefined, enviar).reportar(metrica);
    expect(enviar).not.toHaveBeenCalled();
  });

  it("con URL envía la métrica como JSON", async () => {
    const enviar = vi.fn<EnviarBeacon>(() => true);
    crearReportadorBeacon("https://metricas.ambrosia.pe/vitales", enviar).reportar(metrica);
    expect(enviar).toHaveBeenCalledOnce();
    const [url, datos] = enviar.mock.calls[0]!;
    expect(url).toBe("https://metricas.ambrosia.pe/vitales");
    expect(JSON.parse(await (datos as Blob).text())).toEqual(metrica);
  });
});
