import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useAvisos } from "@/shared/hooks";
import type { Pagina } from "@/shared/utils/pagination";
import type { PagoPendiente } from "../../dominio/pago";
import { clavesPagos } from "../../componentes/hooks/claves-consulta";
import { useResolverPago } from "../../componentes/hooks/use-resolver-pago";
import { textosPagos } from "../../componentes/pagos.textos";
import { crearPagoPendienteDePrueba, crearRepositorioPagosFake } from "../fakes/repositorio-pagos-fake";

const fake = vi.hoisted(() => ({ actual: null as ReturnType<typeof crearRepositorioPagosFake> | null }));

vi.mock("../../componentes/hooks/repositorio", () => ({
  get repositorioPagos() {
    return fake.actual;
  },
}));

const PAGINA: Pagina<PagoPendiente> = {
  items: [
    crearPagoPendienteDePrueba({ pedidoId: "pedido-1", codigo: "AM-0001" }),
    crearPagoPendienteDePrueba({ pedidoId: "pedido-2", codigo: "AM-0002" }),
  ],
  total: 2,
  pagina: 1,
  tamano: 12,
};

function preparar() {
  const clienteConsultas = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  clienteConsultas.setQueryData(clavesPagos.pendientes(1), PAGINA);
  function Envoltorio({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={clienteConsultas}>{children}</QueryClientProvider>;
  }
  const { result } = renderHook(() => useResolverPago(), { wrapper: Envoltorio });
  return { clienteConsultas, result };
}

function codigosEnCache(clienteConsultas: QueryClient) {
  return clienteConsultas
    .getQueryData<Pagina<PagoPendiente>>(clavesPagos.pendientes(1))
    ?.items.map(({ codigo }) => codigo);
}

describe("useResolverPago (optimista)", () => {
  beforeEach(() => {
    fake.actual = crearRepositorioPagosFake();
    useAvisos.setState({ actual: null });
  });

  it("saca el pago de la lista antes de que responda el servidor", async () => {
    let responder: () => void = () => {};
    const repositorio = fake.actual!;
    repositorio.confirmar = (id) =>
      new Promise((resolver) => {
        responder = () => resolver({ pedidoId: id, codigo: "AM-0001", estado: "confirmado" });
      });
    const { clienteConsultas, result } = preparar();
    act(() => result.current.confirmar.mutate("pedido-1"));
    await waitFor(() => expect(codigosEnCache(clienteConsultas)).toEqual(["AM-0002"]));
    expect(
      clienteConsultas.getQueryData<Pagina<PagoPendiente>>(clavesPagos.pendientes(1))?.total,
    ).toBe(1);
    act(() => responder());
    await waitFor(() =>
      expect(useAvisos.getState().actual?.texto).toBe(textosPagos.avisos.confirmado("AM-0001")),
    );
  });

  it("si el servidor falla devuelve el pago a la lista y avisa", async () => {
    fake.actual!.rechazar = async () => {
      throw new Error("conflicto");
    };
    const { clienteConsultas, result } = preparar();
    act(() => result.current.rechazar.mutate({ pedidoId: "pedido-2" }));
    await waitFor(() => expect(result.current.rechazar.isError).toBe(true));
    expect(codigosEnCache(clienteConsultas)).toEqual(["AM-0001", "AM-0002"]);
    expect(useAvisos.getState().actual?.texto).toBe(textosPagos.avisos.error);
  });

  it("usa claves de mutación bajo el prefijo de pedidos", () => {
    const { clienteConsultas, result } = preparar();
    act(() => result.current.confirmar.mutate("pedido-1"));
    expect(clienteConsultas.isMutating({ mutationKey: ["pedidos"] })).toBe(1);
  });
});
