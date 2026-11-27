import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, screen, waitFor, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { reiniciarServidorMock, servidorMock } from "@/mock-server";
import { renderizarConProveedores } from "@/shared/tests/setup/render-with-providers";
import { restaurarAncho, simularAncho } from "@/shared/tests/setup/simular-ancho";
import { textosDashboard as textos } from "../../componentes/dashboard.textos";
import { useContadoresMenu } from "../../componentes/hooks/use-contadores-menu";
import { useResumenDia } from "../../componentes/hooks/use-resumen-dia";
import { PantallaDashboard } from "../../componentes/pantalla-dashboard";

function ingresarComo(correo: string) {
  servidorMock.sesion.iniciar({ correo, contrasena: "12345" });
}

describe("PantallaDashboard", () => {
  beforeEach(() => {
    localStorage.clear();
    reiniciarServidorMock();
    ingresarComo("administrador@ambrosia.com");
    simularAncho(1536);
  });
  afterEach(() => {
    restaurarAncho();
    vi.useRealTimers();
  });

  it("mientras carga muestra el esqueleto de indicadores y gráficos", async () => {
    renderizarConProveedores(<PantallaDashboard />);
    const esqueleto = screen.getByRole("status", { name: textos.cargando });
    expect(within(esqueleto).getAllByTestId("esqueleto-lista")).toHaveLength(3);
  });

  it("muestra los tres indicadores del día", async () => {
    renderizarConProveedores(<PantallaDashboard />);
    const pedidos = await screen.findByRole("region", {
      name: textos.indicadores.pedidos.etiqueta,
    });
    expect(within(pedidos).getByText("14")).toBeInTheDocument();
    expect(within(pedidos).getByText(textos.indicadores.pedidos.detalle(2))).toBeInTheDocument();
    const ventas = screen.getByRole("region", { name: textos.indicadores.ventas.etiqueta });
    expect(within(ventas).getByText("S/ 214.00")).toBeInTheDocument();
    expect(within(ventas).getByText(textos.indicadores.ventas.detalle)).toBeInTheDocument();
    const pagos = screen.getByRole("region", { name: textos.indicadores.pagos.etiqueta });
    expect(within(pagos).getByText("3")).toBeInTheDocument();
    expect(
      within(pagos).getByRole("link", { name: textos.indicadores.pagos.enlace }),
    ).toHaveAttribute("href", "/pagos");
  });

  it("cada bloque de estado lleva a los pedidos filtrados", async () => {
    renderizarConProveedores(<PantallaDashboard />);
    const enlace = await screen.findByRole("link", {
      name: textos.porEstado.verPedidos("En cocina", 2),
    });
    expect(enlace).toHaveAttribute("href", "/pedidos?estado=en_cocina");
    expect(
      screen.getByRole("link", { name: textos.porEstado.verPedidos("Pago rechazado", 1) }),
    ).toHaveAttribute("href", "/pedidos?estado=pago_rechazado");
  });

  it("los gráficos tienen la cifra visible y un nombre accesible por barra", async () => {
    renderizarConProveedores(<PantallaDashboard />);
    const barra = await screen.findByLabelText(textos.porFranja.barra("12:00 – 12:30", 7));
    expect(within(barra).getByText("7")).toBeInTheDocument();
    expect(screen.getByLabelText(textos.porFranja.barra("Inmediata", 3))).toBeInTheDocument();
    expect(screen.getByLabelText(textos.porFranja.barra("1:30 – 2:00", 0))).toBeInTheDocument();
    const plato = screen.getByLabelText(textos.platos.barra("Seco de pollo", 4));
    expect(within(plato).getByText("4")).toBeInTheDocument();
  });

  it("se actualiza al volver a consultar cuando cambia un pago", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    renderizarConProveedores(<PantallaDashboard />);
    await screen.findByRole("region", { name: textos.indicadores.pagos.etiqueta });
    servidorMock.pagos.confirmar("pedido-am-0421");
    await act(async () => {
      await vi.advanceTimersByTimeAsync(15_100);
    });
    const ventas = screen.getByRole("region", { name: textos.indicadores.ventas.etiqueta });
    await waitFor(() => expect(within(ventas).getByText("S/ 235.90")).toBeInTheDocument());
  });

  it("sin permiso muestra el estado de error", async () => {
    ingresarComo("cocinero@ambrosia.com");
    renderizarConProveedores(<PantallaDashboard />);
    expect(await screen.findByText(textos.errorCarga.titulo)).toBeInTheDocument();
  });

  it.each([375, 768, 1280, 1536])("se muestra completo a %i px", async (ancho) => {
    simularAncho(ancho);
    renderizarConProveedores(<PantallaDashboard />);
    expect(await screen.findByText(textos.porEstado.titulo)).toBeInTheDocument();
    expect(screen.getByText(textos.platos.titulo)).toBeInTheDocument();
  });
});

describe("useContadoresMenu", () => {
  beforeEach(() => {
    localStorage.clear();
    reiniciarServidorMock();
  });

  function envoltorio(cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } })) {
    return function Envoltorio({ children }: { children: ReactNode }) {
      return <QueryClientProvider client={cliente}>{children}</QueryClientProvider>;
    };
  }

  it("devuelve los contadores del rol y null mientras carga", async () => {
    ingresarComo("cocinero@ambrosia.com");
    const { result } = renderHook(() => useContadoresMenu(), { wrapper: envoltorio() });
    expect(result.current).toBeNull();
    await waitFor(() => expect(result.current).toEqual({ porPreparar: 2 }));
  });

  it("vuelve a pedir los contadores cuando termina una mutación de pedidos", async () => {
    ingresarComo("cocinero@ambrosia.com");
    const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const { result } = renderHook(() => useContadoresMenu(), { wrapper: envoltorio(cliente) });
    await waitFor(() => expect(result.current).toEqual({ porPreparar: 2 }));
    servidorMock.cocina.empezar("pedido-am-0419");
    await act(() =>
      cliente
        .getMutationCache()
        .build(cliente, { mutationKey: ["pedidos", "cocina", "empezar"], mutationFn: async () => null })
        .execute(undefined),
    );
    await waitFor(() => expect(result.current).toEqual({ porPreparar: 1 }));
  });

  it("el resumen del dashboard llena los contadores del menú sin pedirlos aparte", async () => {
    ingresarComo("administrador@ambrosia.com");
    const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const contadores = vi.spyOn(servidorMock.dashboard, "contadores");
    const { result } = renderHook(
      () => ({ resumen: useResumenDia(), contadores: useContadoresMenu() }),
      { wrapper: envoltorio(cliente) },
    );
    await waitFor(() => expect(result.current.resumen.data).toBeDefined());
    expect(result.current.contadores).toEqual(result.current.resumen.data?.contadores);
    expect(contadores.mock.calls.length).toBeLessThanOrEqual(1);
    contadores.mockRestore();
  });

  it("devuelve null si el servidor falla", async () => {
    const { result } = renderHook(() => useContadoresMenu(), { wrapper: envoltorio() });
    await new Promise((resolver) => setTimeout(resolver, 50));
    expect(result.current).toBeNull();
  });
});
