import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Contador } from "@/shared/componentes";
import { renderizarConProveedores } from "@/shared/tests/setup/render-with-providers";

describe("Contador", () => {
  it("muestra el número con su etiqueta accesible", () => {
    renderizarConProveedores(<Contador valor={1} etiqueta="1 plato en tu pedido" />);
    const contador = screen.getByRole("img", { name: "1 plato en tu pedido" });
    expect(contador).toHaveTextContent("1");
  });

  it("se oculta en 0", () => {
    const { container } = renderizarConProveedores(
      <Contador valor={0} etiqueta="0 platos en tu pedido" />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("limita la cifra a 99+", () => {
    renderizarConProveedores(<Contador valor={120} etiqueta="120 avisos" />);
    expect(screen.getByRole("img", { name: "120 avisos" })).toHaveTextContent("99+");
  });
});
