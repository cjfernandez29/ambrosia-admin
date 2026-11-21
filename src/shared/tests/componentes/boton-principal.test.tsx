import { fireEvent, screen } from "@testing-library/react";
import { Flame } from "lucide-react";
import { describe, expect, it, vi } from "vitest";
import { BotonPrincipal, BotonSecundario } from "@/shared/componentes";
import { renderizarConProveedores } from "@/shared/tests/setup/render-with-providers";

describe("BotonPrincipal", () => {
  it("es un botón real que responde al clic", async () => {
    const alClic = vi.fn();
    const { usuario } = renderizarConProveedores(
      <BotonPrincipal icono={Flame} onClick={alClic}>
        Ver mi plan calórico
      </BotonPrincipal>,
    );

    const boton = screen.getByRole("button", { name: "Ver mi plan calórico" });
    expect(boton).toHaveAttribute("type", "button");
    await usuario.click(boton);
    expect(alClic).toHaveBeenCalledOnce();
  });

  it("cargando: queda deshabilitado, ocupado y no responde", () => {
    const alClic = vi.fn();
    renderizarConProveedores(
      <BotonPrincipal cargando onClick={alClic}>
        Guardando
      </BotonPrincipal>,
    );

    const boton = screen.getByRole("button", { name: "Guardando" });
    expect(boton).toBeDisabled();
    expect(boton).toHaveAttribute("aria-busy", "true");
    expect(screen.getByRole("progressbar", { hidden: true })).toBeInTheDocument();
    fireEvent.click(boton);
    expect(alClic).not.toHaveBeenCalled();
  });

  it("con href se vuelve enlace", () => {
    renderizarConProveedores(<BotonSecundario href="/mi-plan">Mi plan</BotonSecundario>);
    expect(screen.getByRole("link", { name: "Mi plan" })).toHaveAttribute("href", "/mi-plan");
  });

  it("envía formularios con type=submit", () => {
    renderizarConProveedores(<BotonPrincipal type="submit">Guardar</BotonPrincipal>);
    expect(screen.getByRole("button", { name: "Guardar" })).toHaveAttribute("type", "submit");
  });
});
