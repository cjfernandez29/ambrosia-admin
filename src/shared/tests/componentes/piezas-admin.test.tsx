import { screen } from "@testing-library/react";
import { ClipboardList } from "lucide-react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  AvisoBloqueo,
  EncabezadoAdmin,
  EtiquetaAlergia,
  InsigniaContador,
  Interruptor,
  PastillaEstado,
  Pista,
  ProveedorRanuraEncabezado,
  TarjetaIndicador,
} from "@/shared/componentes";
import { renderizarConProveedores } from "@/shared/tests/setup/render-with-providers";

describe("PastillaEstado", () => {
  it("muestra el texto con el tono de la etapa", () => {
    renderizarConProveedores(<PastillaEstado tono="en_cocina">En cocina</PastillaEstado>);
    expect(screen.getByText("En cocina")).toHaveAttribute("data-tono", "en_cocina");
  });

  it("tacha el pago rechazado", () => {
    renderizarConProveedores(<PastillaEstado tono="pago_rechazado">Pago rechazado</PastillaEstado>);
    expect(screen.getByText("Pago rechazado")).toHaveStyle({ textDecoration: "line-through" });
  });
});

describe("InsigniaContador", () => {
  it("anuncia la cantidad con su descripción", () => {
    renderizarConProveedores(<InsigniaContador cantidad={3} descripcion="pagos por confirmar" />);
    expect(screen.getByRole("status", { name: "3 pagos por confirmar" })).toHaveTextContent("3");
  });

  it.each([0, -2, Number.NaN])("no se muestra con %s", (cantidad) => {
    const { container } = renderizarConProveedores(
      <InsigniaContador cantidad={cantidad} descripcion="pedidos" />,
    );
    expect(container).toBeEmptyDOMElement();
  });
});

describe("TarjetaIndicador", () => {
  it("muestra etiqueta, valor, detalle y enlace", () => {
    renderizarConProveedores(
      <TarjetaIndicador
        icono={ClipboardList}
        tono="destacado"
        etiqueta="Pagos por confirmar"
        valor="3"
        detalle="Hoy"
        enlace={{ texto: "Revisar pagos", href: "/pagos" }}
      />,
    );
    const region = screen.getByRole("region", { name: "Pagos por confirmar" });
    expect(region).toHaveTextContent("3");
    expect(region).toHaveTextContent("Hoy");
    expect(screen.getByRole("link", { name: "Revisar pagos" })).toHaveAttribute("href", "/pagos");
  });
});

describe("EtiquetaAlergia", () => {
  it("lista las alergias", () => {
    renderizarConProveedores(<EtiquetaAlergia alergias={["Lechuga", " Maní "]} />);
    expect(screen.getByText("ALERGIA: Lechuga, Maní")).toBeInTheDocument();
  });

  it("no se muestra sin alergias", () => {
    const { container } = renderizarConProveedores(<EtiquetaAlergia alergias={[" "]} />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe("AvisoBloqueo", () => {
  it("muestra el módulo bloqueado y su motivo", () => {
    renderizarConProveedores(<AvisoBloqueo titulo="Suscripciones" texto="Aún no hay planes." />);
    const nota = screen.getByRole("note");
    expect(nota).toHaveTextContent("Suscripciones · Bloqueado");
    expect(nota).toHaveTextContent("Aún no hay planes.");
  });
});

describe("Pista", () => {
  it("es enfocable y expone el texto completo", async () => {
    const { usuario } = renderizarConProveedores(
      <Pista etiqueta="NOTA" texto="Sin cebolla" alerta />,
    );
    await usuario.tab();
    expect(screen.getByLabelText("NOTA: Sin cebolla")).toHaveFocus();
  });
});

describe("Interruptor", () => {
  function Envoltorio({ alCambiar }: { alCambiar: (valor: boolean) => void }) {
    const [activo, setActivo] = useState(true);
    return (
      <Interruptor
        activo={activo}
        nombre="Seco de pollo"
        onCambiar={(valor) => {
          setActivo(valor);
          alCambiar(valor);
        }}
      />
    );
  }

  it("cambia con teclado y actualiza su etiqueta", async () => {
    const alCambiar = vi.fn();
    const { usuario } = renderizarConProveedores(<Envoltorio alCambiar={alCambiar} />);
    const interruptor = screen.getByRole("switch", { name: "Desactivar Seco de pollo" });
    expect(interruptor).toBeChecked();
    interruptor.focus();
    await usuario.keyboard(" ");
    expect(alCambiar).toHaveBeenCalledWith(false);
    expect(screen.getByRole("switch", { name: "Activar Seco de pollo" })).not.toBeChecked();
  });
});

describe("EncabezadoAdmin", () => {
  it("muestra título, fecha de Lima, descripción y acción", () => {
    renderizarConProveedores(
      <EncabezadoAdmin
        titulo="Pedidos"
        fecha={new Date("2026-10-31T15:00:00Z")}
        descripcion="Todos los pedidos del día."
        accion={<button type="button">Crear</button>}
      />,
    );
    expect(screen.getByRole("heading", { level: 1, name: "Pedidos" })).toBeInTheDocument();
    expect(screen.getByText("Sábado 31 de octubre")).toBeInTheDocument();
    expect(screen.getByText("Todos los pedidos del día.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Crear" })).toBeInTheDocument();
  });

  it("sin proveedor no pinta la ranura", () => {
    renderizarConProveedores(<EncabezadoAdmin titulo="Pedidos" />);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("pinta la ranura del proveedor después de la fecha y se registra mientras está montado", () => {
    const quitar = vi.fn();
    const registrar = vi.fn(() => quitar);
    const { unmount } = renderizarConProveedores(
      <ProveedorRanuraEncabezado
        contenido={<button type="button">Usuario</button>}
        registrar={registrar}
      >
        <EncabezadoAdmin titulo="Pedidos" fecha={new Date("2026-10-31T15:00:00Z")} />
      </ProveedorRanuraEncabezado>,
    );
    const fecha = screen.getByText("Sábado 31 de octubre");
    const boton = screen.getByRole("button", { name: "Usuario" });
    expect(fecha.compareDocumentPosition(boton)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(registrar).toHaveBeenCalledOnce();
    unmount();
    expect(quitar).toHaveBeenCalledOnce();
  });
});
