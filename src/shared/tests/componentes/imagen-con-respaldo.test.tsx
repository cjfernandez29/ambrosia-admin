import { fireEvent, screen } from "@testing-library/react";
import { Utensils } from "lucide-react";
import { describe, expect, it } from "vitest";
import { ImagenConRespaldo } from "@/shared/componentes";
import { renderizarConProveedores } from "@/shared/tests/setup/render-with-providers";

describe("ImagenConRespaldo", () => {
  it("sin foto muestra el ícono con el nombre del plato", () => {
    const { container } = renderizarConProveedores(
      <ImagenConRespaldo
        src={null}
        alt="Seco de pollo"
        icono={Utensils}
        tinte="secoDePollo"
        alto={180}
      />,
    );
    expect(screen.getByRole("img", { name: "Seco de pollo" }).tagName.toLowerCase()).toBe("svg");
    expect(container.querySelector("img")).toBeNull();
  });

  it("con foto usa la imagen y vuelve al ícono si falla la carga", () => {
    const { container } = renderizarConProveedores(
      <ImagenConRespaldo
        src="/images/platos/pescado.jpg"
        alt="Pescado a la plancha"
        icono={Utensils}
        tinte="pescadoALaPlancha"
        alto={180}
      />,
    );
    const foto = container.querySelector("img");
    expect(foto).not.toBeNull();
    expect(foto).toHaveAttribute("alt", "Pescado a la plancha");

    fireEvent.error(foto as HTMLImageElement);
    expect(container.querySelector("img")).toBeNull();
    expect(screen.getByRole("img", { name: "Pescado a la plancha" }).tagName.toLowerCase()).toBe(
      "svg",
    );
  });
});
