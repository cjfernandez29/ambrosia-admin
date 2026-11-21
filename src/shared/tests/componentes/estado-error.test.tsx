import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { EstadoError } from "@/shared/componentes";
import { textosComponentes } from "@/shared/componentes/componentes.textos";
import { renderizarConProveedores } from "@/shared/tests/setup/render-with-providers";

describe("EstadoError", () => {
  it("muestra el mensaje por defecto como alerta y reintenta", async () => {
    const alReintentar = vi.fn();
    const { usuario } = renderizarConProveedores(<EstadoError alReintentar={alReintentar} />);

    const alerta = screen.getByRole("alert");
    expect(alerta).toHaveTextContent(textosComponentes.estadoError.titulo);
    expect(alerta).toHaveTextContent(textosComponentes.estadoError.texto);

    await usuario.click(
      screen.getByRole("button", { name: textosComponentes.estadoError.reintentar }),
    );
    expect(alReintentar).toHaveBeenCalledOnce();
  });

  it("acepta título y texto propios", () => {
    renderizarConProveedores(
      <EstadoError titulo="No cargó el menú" texto="Revisa tu conexión." alReintentar={() => {}} />,
    );
    expect(screen.getByRole("heading", { name: "No cargó el menú" })).toBeInTheDocument();
    expect(screen.getByText("Revisa tu conexión.")).toBeInTheDocument();
  });
});
