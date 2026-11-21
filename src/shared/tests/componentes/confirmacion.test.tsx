import { screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Confirmacion } from "@/shared/componentes";
import { renderizarConProveedores } from "@/shared/tests/setup/render-with-providers";

function renderizarConfirmacion() {
  const alConfirmar = vi.fn();
  const alCancelar = vi.fn();
  const resultado = renderizarConProveedores(
    <Confirmacion
      abierta
      titulo="¿Cambiar el plato?"
      texto="Reemplazaremos el anterior."
      confirmar="Cambiar plato"
      cancelar="Cancelar"
      alConfirmar={alConfirmar}
      alCancelar={alCancelar}
    />,
  );
  return { ...resultado, alConfirmar, alCancelar };
}

describe("Confirmacion", () => {
  it("pone el foco inicial en Cancelar", async () => {
    renderizarConfirmacion();
    await waitFor(() => expect(screen.getByRole("button", { name: "Cancelar" })).toHaveFocus());
  });

  it("confirma y cancela", async () => {
    const { usuario, alConfirmar, alCancelar } = renderizarConfirmacion();
    expect(screen.getByRole("dialog", { name: "¿Cambiar el plato?" })).toBeInTheDocument();

    await usuario.click(screen.getByRole("button", { name: "Cambiar plato" }));
    expect(alConfirmar).toHaveBeenCalledOnce();

    await usuario.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(alCancelar).toHaveBeenCalledOnce();
  });
});
