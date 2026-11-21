import { screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Ventana } from "@/shared/componentes";
import { renderizarConProveedores } from "@/shared/tests/setup/render-with-providers";

function renderizarVentana(alCerrar = vi.fn()) {
  const resultado = renderizarConProveedores(
    <Ventana
      abierta
      alCerrar={alCerrar}
      titulo="Control Diario Calórico"
      subtitulo="Responde unas preguntas"
    >
      Contenido
    </Ventana>,
  );
  return { ...resultado, alCerrar };
}

describe("Ventana", () => {
  it("tiene el título como nombre accesible y el subtítulo como descripción", () => {
    renderizarVentana();
    const dialogo = screen.getByRole("dialog", { name: "Control Diario Calórico" });
    expect(dialogo).toHaveAccessibleDescription("Responde unas preguntas");
    expect(screen.getByText("Contenido")).toBeInTheDocument();
  });

  it("cierra con el botón X", async () => {
    const { usuario, alCerrar } = renderizarVentana();
    await usuario.click(screen.getByRole("button", { name: "Cerrar" }));
    expect(alCerrar).toHaveBeenCalledOnce();
  });

  it("cierra con Escape", async () => {
    const { usuario, alCerrar } = renderizarVentana();
    await waitFor(() =>
      expect(screen.getByRole("dialog")).toContainElement(document.activeElement as HTMLElement),
    );
    await usuario.keyboard("{Escape}");
    expect(alCerrar).toHaveBeenCalledOnce();
  });

  it("cerrada no se muestra", () => {
    renderizarConProveedores(
      <Ventana abierta={false} alCerrar={() => undefined} titulo="Oculta" />,
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
