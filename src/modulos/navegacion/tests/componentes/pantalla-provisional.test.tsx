import { screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderizarConProveedores } from "@/shared/tests/setup/render-with-providers";
import { restaurarAncho, simularAncho } from "@/shared/tests/setup/simular-ancho";
import { formatearFechaLarga } from "@/shared/utils/dates";
import { PantallaProvisional } from "../../componentes/pantalla-provisional";

describe("PantallaProvisional", () => {
  afterEach(() => {
    restaurarAncho();
    vi.useRealTimers();
  });

  it("muestra el título de la sección, la fecha larga de Lima y Disponible pronto", () => {
    vi.useFakeTimers({ now: new Date("2026-10-31T15:00:00.000Z"), toFake: ["Date"] });
    simularAncho(1280);
    renderizarConProveedores(<PantallaProvisional seccion="cocina" />);
    expect(screen.getByRole("heading", { level: 1, name: "Cocina" })).toBeInTheDocument();
    expect(screen.getByText("Sábado 31 de octubre")).toBeInTheDocument();
    expect(formatearFechaLarga(new Date())).toBe("Sábado 31 de octubre");
    expect(
      screen.getByRole("heading", { level: 2, name: "Disponible pronto" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("main")).toHaveAttribute("id", "contenido");
  });
});
