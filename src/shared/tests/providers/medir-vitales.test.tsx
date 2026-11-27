import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { ReportadorMetricas } from "@/shared/infraestructura/metrics/reportador-metricas";
import { MedirVitales } from "@/shared/providers/medir-vitales";

vi.mock("next/navigation", () => ({ usePathname: () => "/pagos" }));
vi.mock("next/web-vitals", () => ({
  useReportWebVitals: (alReportar: (metrica: object) => void) =>
    alReportar({ name: "INP", value: 120, id: "m-1", rating: "good" }),
}));

describe("MedirVitales", () => {
  it("pasa cada métrica al reportador con la ruta actual", () => {
    const reportar = vi.fn();
    const reportador: ReportadorMetricas = { reportar };
    const { container } = render(<MedirVitales reportador={reportador} />);
    expect(container).toBeEmptyDOMElement();
    expect(reportar).toHaveBeenCalledWith({
      nombre: "INP",
      valor: 120,
      id: "m-1",
      calificacion: "good",
      ruta: "/pagos",
    });
  });
});
