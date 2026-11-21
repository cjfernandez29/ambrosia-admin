import { describe, expect, it } from "vitest";
import { TextoConNegritas } from "@/shared/componentes";
import { renderizarConProveedores } from "@/shared/tests/setup/render-with-providers";

describe("TextoConNegritas", () => {
  it("convierte **texto** en <strong>", () => {
    const { container } = renderizarConProveedores(
      <p>
        <TextoConNegritas texto="Tu almuerzo es de **1,075 kcal**." />
      </p>,
    );
    const negritas = container.querySelectorAll("strong");
    expect(negritas).toHaveLength(1);
    expect(negritas[0]).toHaveTextContent("1,075 kcal");
    expect(container).toHaveTextContent("Tu almuerzo es de 1,075 kcal.");
  });

  it("nunca inyecta HTML", () => {
    const { container } = renderizarConProveedores(
      <p>
        <TextoConNegritas
          texto={'<img src=x onerror="alert(1)"><script>alert(1)</script>**hola**'}
        />
      </p>,
    );
    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector("script")).toBeNull();
    expect(container).toHaveTextContent(
      '<img src=x onerror="alert(1)"><script>alert(1)</script>hola',
    );
  });
});
