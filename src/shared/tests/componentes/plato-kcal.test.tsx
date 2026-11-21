import { screen } from "@testing-library/react";
import { Utensils } from "lucide-react";
import { describe, expect, it } from "vitest";
import { PlatoKcal } from "@/shared/componentes";
import { renderizarConProveedores } from "@/shared/tests/setup/render-with-providers";

describe("PlatoKcal", () => {
  it("anuncia las kcal formateadas", () => {
    renderizarConProveedores(<PlatoKcal tamano={150} kcal={2064} />);
    expect(screen.getByRole("img", { name: "2,064 kcal" })).toBeInTheDocument();
    expect(screen.getByText("2,064")).toBeInTheDocument();
  });

  it("usa la etiqueta propia bajo la cifra", () => {
    renderizarConProveedores(<PlatoKcal tamano={120} kcal={1075} etiqueta="kcal hoy" />);
    expect(screen.getByRole("img", { name: "1,075 kcal hoy" })).toBeInTheDocument();
  });

  it("con ícono y etiqueta usa la etiqueta como nombre", () => {
    renderizarConProveedores(<PlatoKcal tamano={84} icono={Utensils} etiqueta="Menú del día" />);
    expect(screen.getByRole("img", { name: "Menú del día" })).toBeInTheDocument();
  });

  it("con ícono y sin etiqueta es decorativo", () => {
    const { container } = renderizarConProveedores(<PlatoKcal tamano={44} icono={Utensils} />);
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(container.firstElementChild).toHaveAttribute("aria-hidden", "true");
  });
});
