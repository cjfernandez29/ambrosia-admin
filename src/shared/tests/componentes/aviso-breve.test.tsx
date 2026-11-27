import { act, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DURACION_AVISO_MS } from "@/shared/componentes";
import { useAvisos } from "@/shared/hooks";
import { renderizarConProveedores } from "@/shared/tests/setup/render-with-providers";

describe("AvisoBreve", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    useAvisos.getState().cerrar();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("aparece al llamar mostrar() y desaparece a los 3 s", () => {
    renderizarConProveedores(<div />);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();

    act(() => useAvisos.getState().mostrar("Control guardado"));
    expect(screen.getByRole("status")).toHaveTextContent("Control guardado");

    act(() => vi.advanceTimersByTime(DURACION_AVISO_MS - 100));
    expect(screen.getByText("Control guardado")).toBeInTheDocument();

    act(() => vi.advanceTimersByTime(200));
    expect(useAvisos.getState().actual).toBeNull();
    expect(screen.queryByText("Control guardado")).not.toBeInTheDocument();
  });

  it("se cierra antes de tiempo con el botón Cerrar aviso", () => {
    renderizarConProveedores(<div />);
    act(() => useAvisos.getState().mostrar("Plato guardado"));

    fireEvent.click(screen.getByRole("button", { name: "Cerrar aviso" }));
    act(() => vi.advanceTimersByTime(500));

    expect(useAvisos.getState().actual).toBeNull();
    expect(screen.queryByText("Plato guardado")).not.toBeInTheDocument();
  });

  it("un aviso nuevo reemplaza al anterior", () => {
    renderizarConProveedores(<div />);
    act(() => useAvisos.getState().mostrar("Control guardado"));
    act(() => useAvisos.getState().mostrar("Menú del día desbloqueado"));

    expect(screen.queryByText("Control guardado")).not.toBeInTheDocument();
    expect(screen.getByText("Menú del día desbloqueado")).toBeInTheDocument();
  });
});
