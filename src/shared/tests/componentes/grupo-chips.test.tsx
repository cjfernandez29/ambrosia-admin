import { fireEvent, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { ChipOpcion, GrupoChips } from "@/shared/componentes";
import { renderizarConProveedores } from "@/shared/tests/setup/render-with-providers";

const opciones = [
  { valor: "sedentario", etiqueta: "Sedentario" },
  { valor: "ligero", etiqueta: "Ligero" },
  { valor: "moderado", etiqueta: "Moderado", deshabilitado: true },
  { valor: "activo", etiqueta: "Muy activo" },
] as const;

type Valor = (typeof opciones)[number]["valor"];

function GrupoUnico({ inicial = null }: { inicial?: Valor | null }) {
  const [valor, setValor] = useState<Valor | null>(inicial);
  return (
    <GrupoChips
      etiqueta="Nivel de actividad"
      opciones={opciones}
      valor={valor}
      onCambiar={setValor}
    />
  );
}

function GrupoMultiple() {
  const [valores, setValores] = useState<Valor[]>(["ligero"]);
  return (
    <GrupoChips
      multiple
      etiqueta="Alergias"
      opciones={opciones}
      valores={valores}
      onCambiar={setValores}
    />
  );
}

describe("ChipOpcion", () => {
  it("expone su estado con aria-checked", () => {
    renderizarConProveedores(<ChipOpcion etiqueta="Maní" seleccionado onClick={() => undefined} />);
    expect(screen.getByRole("checkbox", { name: "Maní" })).toHaveAttribute("aria-checked", "true");
  });

  it("deshabilitado no responde y sale del orden de tabulación", () => {
    const alClic = vi.fn();
    renderizarConProveedores(
      <ChipOpcion etiqueta="Maní" seleccionado={false} deshabilitado onClick={alClic} />,
    );
    const chip = screen.getByRole("checkbox", { name: "Maní" });
    expect(chip).toHaveAttribute("aria-disabled", "true");
    expect(chip).toHaveAttribute("tabindex", "-1");
    fireEvent.click(chip);
    expect(alClic).not.toHaveBeenCalled();
  });
});

describe("GrupoChips · selección única", () => {
  it("es un radiogroup con nombre y marca la opción elegida", async () => {
    const { usuario } = renderizarConProveedores(<GrupoUnico />);

    expect(screen.getByRole("radiogroup", { name: "Nivel de actividad" })).toBeInTheDocument();
    const ligero = screen.getByRole("radio", { name: "Ligero" });
    expect(ligero).toHaveAttribute("aria-checked", "false");

    await usuario.click(ligero);
    expect(ligero).toHaveAttribute("aria-checked", "true");

    await usuario.click(screen.getByRole("radio", { name: "Sedentario" }));
    expect(ligero).toHaveAttribute("aria-checked", "false");
    expect(screen.getByRole("radio", { name: "Sedentario" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
  });

  it("solo la opción elegida entra en el orden de tabulación", () => {
    renderizarConProveedores(<GrupoUnico inicial="ligero" />);
    expect(screen.getByRole("radio", { name: "Ligero" })).toHaveAttribute("tabindex", "0");
    expect(screen.getByRole("radio", { name: "Sedentario" })).toHaveAttribute("tabindex", "-1");
  });

  it("las flechas mueven el foco, saltan las deshabilitadas y Enter elige", async () => {
    const { usuario } = renderizarConProveedores(<GrupoUnico inicial="ligero" />);

    await usuario.tab();
    expect(screen.getByRole("radio", { name: "Ligero" })).toHaveFocus();

    await usuario.keyboard("{ArrowRight}");
    const muyActivo = screen.getByRole("radio", { name: "Muy activo" });
    expect(muyActivo).toHaveFocus();
    expect(muyActivo).toHaveAttribute("aria-checked", "false");

    await usuario.keyboard("{ArrowRight}");
    expect(screen.getByRole("radio", { name: "Sedentario" })).toHaveFocus();

    await usuario.keyboard("{ArrowLeft}");
    expect(muyActivo).toHaveFocus();

    await usuario.keyboard("{Enter}");
    expect(muyActivo).toHaveAttribute("aria-checked", "true");
  });
});

describe("GrupoChips · selección múltiple", () => {
  it("es un group de casillas que se marcan y desmarcan", async () => {
    const { usuario } = renderizarConProveedores(<GrupoMultiple />);

    expect(screen.getByRole("group", { name: "Alergias" })).toBeInTheDocument();
    const ligero = screen.getByRole("checkbox", { name: "Ligero" });
    const sedentario = screen.getByRole("checkbox", { name: "Sedentario" });
    expect(ligero).toHaveAttribute("aria-checked", "true");

    await usuario.click(sedentario);
    expect(sedentario).toHaveAttribute("aria-checked", "true");
    expect(ligero).toHaveAttribute("aria-checked", "true");

    await usuario.click(ligero);
    expect(ligero).toHaveAttribute("aria-checked", "false");
  });

  it("todas las opciones habilitadas son tabulables", () => {
    renderizarConProveedores(<GrupoMultiple />);
    expect(screen.getByRole("checkbox", { name: "Sedentario" })).toHaveAttribute("tabindex", "0");
    expect(screen.getByRole("checkbox", { name: "Moderado" })).toHaveAttribute("tabindex", "-1");
  });
});
