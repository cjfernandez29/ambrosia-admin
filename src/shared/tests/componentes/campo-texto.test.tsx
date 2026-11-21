import { screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { CampoTexto } from "@/shared/componentes";
import { renderizarConProveedores } from "@/shared/tests/setup/render-with-providers";

function CampoControlado() {
  const [valor, setValor] = useState("Sin cebolla");
  return (
    <CampoTexto
      label="Nota para cocina"
      value={valor}
      onChange={(evento) => setValor(evento.target.value)}
      contador
      longitudMaxima={20}
    />
  );
}

describe("CampoTexto", () => {
  it("muestra el contador de un campo controlado y se actualiza al escribir", async () => {
    const { usuario } = renderizarConProveedores(<CampoControlado />);
    expect(screen.getByText("11/20")).toBeInTheDocument();

    await usuario.type(screen.getByLabelText("Nota para cocina"), ", gracias");
    expect(screen.getByText("20/20")).toBeInTheDocument();
  });

  it("no deja pasar el largo máximo", async () => {
    const { usuario } = renderizarConProveedores(<CampoControlado />);
    const campo = screen.getByLabelText("Nota para cocina");
    expect(campo).toHaveAttribute("maxLength", "20");

    await usuario.type(campo, " y sin ají por favor");
    expect(campo).toHaveValue("Sin cebolla y sin aj");
  });

  it("cuenta también sin control y conserva el texto de ayuda", async () => {
    const { usuario } = renderizarConProveedores(
      <CampoTexto label="Alergia" helperText="Solo letras" contador longitudMaxima={40} />,
    );
    expect(screen.getByText("0/40")).toBeInTheDocument();
    expect(screen.getByText("Solo letras")).toBeInTheDocument();

    await usuario.type(screen.getByLabelText("Alergia"), "Maní");
    expect(screen.getByText("4/40")).toBeInTheDocument();
  });

  it("sin contador no muestra la cuenta", () => {
    renderizarConProveedores(<CampoTexto label="Nombre" defaultValue="Carlos" />);
    expect(screen.queryByText(/\/\d+/)).not.toBeInTheDocument();
  });
});
