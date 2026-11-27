import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  EsqueletoLista,
  EsqueletoPantalla,
  EsqueletoTabla,
  EsqueletoTarjeta,
} from "@/shared/componentes";
import { textosComponentes } from "@/shared/componentes/componentes.textos";
import { renderizarConProveedores } from "@/shared/tests/setup/render-with-providers";

describe("esqueletos", () => {
  it("la tarjeta anuncia la carga solo cuando recibe etiqueta", () => {
    const { unmount } = renderizarConProveedores(<EsqueletoTarjeta etiqueta="Cargando platos" />);
    expect(screen.getByRole("status", { name: "Cargando platos" })).toHaveAttribute(
      "aria-busy",
      "true",
    );
    unmount();
    renderizarConProveedores(<EsqueletoTarjeta />);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("la lista pinta tantas tarjetas como elementos", () => {
    renderizarConProveedores(<EsqueletoLista etiqueta="Cargando" elementos={4} />);
    const lista = screen.getByRole("status", { name: "Cargando" });
    expect(within(lista).getAllByTestId("esqueleto-tarjeta")).toHaveLength(4);
  });

  it("la tabla pinta las filas pedidas", () => {
    renderizarConProveedores(<EsqueletoTabla etiqueta="Cargando pedidos" filas={3} columnas={4} />);
    const tabla = screen.getByRole("status", { name: "Cargando pedidos" });
    expect(within(tabla).getAllByTestId("esqueleto-fila")).toHaveLength(3);
  });

  it("la pantalla de carga usa el contenedor principal y anuncia la carga", () => {
    renderizarConProveedores(<EsqueletoPantalla />);
    expect(screen.getByRole("main")).toBeInTheDocument();
    expect(
      screen.getByRole("status", { name: textosComponentes.cargando.etiqueta }),
    ).toBeInTheDocument();
  });
});
