import { fireEvent, screen, within } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  Buscador,
  FiltrosChips,
  Paginacion,
  TablaPaginada,
  type ColumnaTabla,
} from "@/shared/componentes";
import { renderizarConProveedores } from "@/shared/tests/setup/render-with-providers";
import { restaurarAncho, simularAncho } from "@/shared/tests/setup/simular-ancho";

afterEach(() => {
  restaurarAncho();
});

const opciones = [
  { valor: "todos", etiqueta: "Todos", cantidad: 10 },
  { valor: "en_cocina", etiqueta: "En cocina", cantidad: 4 },
] as const;

type Valor = (typeof opciones)[number]["valor"];

function Filtros({ alCambiar }: { alCambiar: (valor: Valor) => void }) {
  const [valor, setValor] = useState<Valor>("todos");
  return (
    <FiltrosChips
      etiqueta="Filtros por estado"
      opciones={opciones}
      valor={valor}
      onCambiar={(nuevo) => {
        setValor(nuevo);
        alCambiar(nuevo);
      }}
    />
  );
}

describe("FiltrosChips", () => {
  it("en escritorio muestra chips con su cantidad", async () => {
    simularAncho(1280);
    const alCambiar = vi.fn();
    const { usuario } = renderizarConProveedores(<Filtros alCambiar={alCambiar} />);
    const grupo = screen.getByRole("group", { name: "Filtros por estado" });
    expect(within(grupo).getByRole("button", { name: "Todos 10" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await usuario.click(within(grupo).getByRole("button", { name: "En cocina 4" }));
    expect(alCambiar).toHaveBeenCalledWith("en_cocina");
    expect(within(grupo).getByRole("button", { name: "En cocina 4" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("en tablet y celular pasa a un selector", async () => {
    simularAncho(768);
    const alCambiar = vi.fn();
    const { usuario } = renderizarConProveedores(<Filtros alCambiar={alCambiar} />);
    expect(screen.queryByRole("group")).not.toBeInTheDocument();
    await usuario.click(screen.getByRole("combobox"));
    await usuario.click(screen.getByRole("option", { name: "En cocina (4)" }));
    expect(alCambiar).toHaveBeenCalledWith("en_cocina");
  });
});

describe("Buscador", () => {
  function Envoltorio({ alCambiar }: { alCambiar: (valor: string) => void }) {
    const [valor, setValor] = useState("");
    return (
      <Buscador
        etiqueta="Buscar pedido"
        valor={valor}
        onCambiar={(nuevo) => {
          setValor(nuevo);
          alCambiar(nuevo);
        }}
      />
    );
  }

  it("escribe, limita el largo y se limpia", async () => {
    const alCambiar = vi.fn();
    const { usuario } = renderizarConProveedores(<Envoltorio alCambiar={alCambiar} />);
    const campo = screen.getByRole("searchbox", { name: "Buscar pedido" });
    await usuario.type(campo, "AM-1");
    expect(campo).toHaveValue("AM-1");
    fireEvent.change(campo, { target: { value: "x".repeat(120) } });
    expect(alCambiar).toHaveBeenLastCalledWith("x".repeat(80));
    await usuario.click(screen.getByRole("button", { name: "Limpiar búsqueda" }));
    expect(campo).toHaveValue("");
  });
});

describe("Paginacion", () => {
  it("navega entre páginas y marca la actual", async () => {
    simularAncho(1280);
    const onCambiar = vi.fn();
    const { usuario } = renderizarConProveedores(
      <Paginacion total={46} porPagina={10} pagina={1} unidad="pedidos" onCambiar={onCambiar} />,
    );
    expect(screen.getByText("Mostrando 1–10 de 46 pedidos")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Página 1" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("button", { name: "Página anterior" })).toBeDisabled();
    await usuario.click(screen.getByRole("button", { name: "Página siguiente" }));
    expect(onCambiar).toHaveBeenCalledWith(2);
    await usuario.click(screen.getByRole("button", { name: "Página 5" }));
    expect(onCambiar).toHaveBeenCalledWith(5);
  });

  it("en celular oculta el resumen y los textos de los botones", () => {
    simularAncho(375);
    renderizarConProveedores(
      <Paginacion total={46} porPagina={10} pagina={5} unidad="pedidos" onCambiar={vi.fn()} />,
    );
    expect(screen.queryByText(/Mostrando/)).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Página siguiente" })).toBeDisabled();
    expect(screen.queryByText("Siguiente")).not.toBeInTheDocument();
  });

  it("no se muestra sin elementos", () => {
    const { container } = renderizarConProveedores(
      <Paginacion total={0} porPagina={10} pagina={1} unidad="pedidos" onCambiar={vi.fn()} />,
    );
    expect(container).toBeEmptyDOMElement();
  });
});

interface Fila {
  codigo: string;
  cliente: string;
  plato: string;
}

const columnas: ColumnaTabla<Fila>[] = [
  { id: "codigo", encabezado: "Código", celda: (fila) => fila.codigo, esencial: true },
  { id: "cliente", encabezado: "Cliente", celda: (fila) => fila.cliente, esencial: true },
  { id: "plato", encabezado: "Plato", celda: (fila) => fila.plato },
];

const filas: Fila[] = [
  { codigo: "AM-1024", cliente: "Carlos Ramírez", plato: "Seco de pollo" },
  { codigo: "AM-1025", cliente: "Rosa Díaz", plato: "Lomo saltado" },
];

describe("TablaPaginada", () => {
  it("en escritorio muestra todas las columnas y la paginación", () => {
    simularAncho(1536);
    renderizarConProveedores(
      <TablaPaginada
        titulo="Pedidos"
        columnas={columnas}
        filas={filas}
        claveFila={(fila) => fila.codigo}
        textoVacio="Sin pedidos"
        paginacion={{ total: 2, porPagina: 10, pagina: 1, unidad: "pedidos", onCambiar: vi.fn() }}
      />,
    );
    const tabla = screen.getByRole("table", { name: "Pedidos" });
    expect(within(tabla).getAllByRole("columnheader")).toHaveLength(3);
    expect(within(tabla).getByRole("columnheader", { name: "Plato" })).toHaveAttribute(
      "scope",
      "col",
    );
    expect(within(tabla).getAllByRole("row")).toHaveLength(3);
    expect(screen.getByRole("navigation", { name: "Paginación" })).toBeInTheDocument();
  });

  it("en celular solo muestra las columnas esenciales", () => {
    simularAncho(375);
    renderizarConProveedores(
      <TablaPaginada
        titulo="Pedidos"
        columnas={columnas}
        filas={filas}
        claveFila={(fila) => fila.codigo}
        textoVacio="Sin pedidos"
      />,
    );
    expect(screen.getAllByRole("columnheader")).toHaveLength(2);
    expect(screen.queryByText("Seco de pollo")).not.toBeInTheDocument();
  });

  it("muestra el texto vacío sin paginación", () => {
    renderizarConProveedores(
      <TablaPaginada
        titulo="Pedidos"
        columnas={columnas}
        filas={[]}
        claveFila={(fila) => fila.codigo}
        textoVacio="No hay pedidos con estos filtros."
        paginacion={{ total: 0, porPagina: 10, pagina: 1, unidad: "pedidos", onCambiar: vi.fn() }}
      />,
    );
    expect(screen.getByText("No hay pedidos con estos filtros.")).toBeInTheDocument();
    expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
  });

  it("con alPulsarFila la fila responde al clic y a Enter", async () => {
    const alPulsarFila = vi.fn();
    const { usuario } = renderizarConProveedores(
      <TablaPaginada
        titulo="Pedidos"
        columnas={columnas}
        filas={filas}
        claveFila={(fila) => fila.codigo}
        textoVacio="Sin pedidos"
        alPulsarFila={alPulsarFila}
        etiquetaFila={(fila) => `Abrir ${fila.codigo}`}
      />,
    );
    await usuario.click(screen.getByText("Rosa Díaz"));
    expect(alPulsarFila).toHaveBeenLastCalledWith(filas[1]);
    const fila = screen.getByRole("row", { name: "Abrir AM-1024" });
    fila.focus();
    await usuario.keyboard("{Enter}");
    expect(alPulsarFila).toHaveBeenLastCalledWith(filas[0]);
    expect(alPulsarFila).toHaveBeenCalledTimes(2);
  });

  it("sin alPulsarFila la fila no es interactiva", () => {
    renderizarConProveedores(
      <TablaPaginada
        titulo="Pedidos"
        columnas={columnas}
        filas={filas}
        claveFila={(fila) => fila.codigo}
        textoVacio="Sin pedidos"
      />,
    );
    const fila = screen.getByText("AM-1024").closest("tr");
    expect(fila).not.toHaveAttribute("tabindex");
  });
});
