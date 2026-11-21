import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Casilla } from "@/shared/componentes";
import { renderizarConProveedores } from "@/shared/tests/setup/render-with-providers";

describe("Casilla", () => {
  it("es un checkbox real con su etiqueta y avisa el nuevo valor", async () => {
    const alCambiar = vi.fn();
    const { usuario } = renderizarConProveedores(
      <Casilla marcada={false} onCambiar={alCambiar}>
        Acepto las condiciones
      </Casilla>,
    );

    const casilla = screen.getByRole("checkbox", { name: "Acepto las condiciones" });
    expect(casilla).not.toBeChecked();
    await usuario.click(screen.getByText("Acepto las condiciones"));
    expect(alCambiar).toHaveBeenCalledWith(true);
  });

  it("deshabilitada no responde", async () => {
    const alCambiar = vi.fn();
    const { usuario } = renderizarConProveedores(
      <Casilla marcada onCambiar={alCambiar} deshabilitada>
        Acepto
      </Casilla>,
    );

    const casilla = screen.getByRole("checkbox", { name: "Acepto" });
    expect(casilla).toBeChecked();
    expect(casilla).toBeDisabled();
    await usuario.click(casilla).catch(() => undefined);
    expect(alCambiar).not.toHaveBeenCalled();
  });
});
