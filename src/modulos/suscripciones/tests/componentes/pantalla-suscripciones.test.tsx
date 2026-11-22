import { screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { rolesQuePuedenVer } from "@/modulos/autenticacion";
import { RUTAS } from "@/shared/config/routes";
import { renderizarConProveedores } from "@/shared/tests/setup/render-with-providers";
import { restaurarAncho, simularAncho } from "@/shared/tests/setup/simular-ancho";
import { PantallaSuscripciones } from "../../componentes/pantalla-suscripciones";
import { textosSuscripciones as textos } from "../../componentes/suscripciones.textos";

describe("PantallaSuscripciones", () => {
  afterEach(() => restaurarAncho());

  it("muestra el aviso de bloqueo del diseño", () => {
    simularAncho(1536);
    renderizarConProveedores(<PantallaSuscripciones />);
    expect(screen.getByRole("heading", { name: textos.titulo })).toBeInTheDocument();
    const aviso = screen.getByRole("note");
    expect(within(aviso).getByText(textos.bloqueo.texto)).toBeInTheDocument();
  });

  it("la vista de ejemplo está atenuada, inerte y oculta para lectores de pantalla", () => {
    renderizarConProveedores(<PantallaSuscripciones />);
    const vista = document.querySelector("[data-vista-ejemplo]");
    expect(vista).not.toBeNull();
    expect(vista).toHaveAttribute("inert");
    expect(vista).toHaveAttribute("aria-hidden", "true");
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("no ofrece ningún botón ni enlace accesible", () => {
    renderizarConProveedores(<PantallaSuscripciones />);
    expect(screen.queryAllByRole("button")).toHaveLength(0);
    expect(screen.queryAllByRole("link")).toHaveLength(0);
  });

  it("solo el administrador puede ver la ruta", () => {
    expect(rolesQuePuedenVer(RUTAS.suscripciones)).toEqual(["administrador"]);
  });

  it.each([375, 768, 1280, 1536])("se muestra a %i px", (ancho) => {
    simularAncho(ancho);
    renderizarConProveedores(<PantallaSuscripciones />);
    expect(screen.getByRole("note")).toBeInTheDocument();
  });
});
