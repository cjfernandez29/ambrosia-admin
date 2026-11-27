import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useAvisos } from "@/shared/hooks";
import type { EntregaResuelta, MisEntregas } from "../../dominio/entrega";
import { textosEntregas } from "../../componentes/entregas.textos";
import { clavesAsignar, useAccionesAsignar } from "../../componentes/hooks/use-asignar-entregas";
import {
  claveMisEntregasPagina,
  useMarcarEntregado,
} from "../../componentes/hooks/use-mis-entregas";
import {
  crearMisEntregasDePrueba,
  crearPedidoListoDePrueba,
  crearRepositorioEntregasFake,
  crearRepositorioMisEntregasFake,
} from "../fakes/entregas-fakes";

const dobles = vi.hoisted(() => ({
  entregas: null as ReturnType<typeof crearRepositorioEntregasFake> | null,
  mias: null as ReturnType<typeof crearRepositorioMisEntregasFake> | null,
}));

vi.mock("../../componentes/hooks/repositorios", () => ({
  get repositorioEntregas() {
    return dobles.entregas;
  },
  get repositorioMisEntregas() {
    return dobles.mias;
  },
}));

function crearEntorno() {
  const cliente = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  function Envoltorio({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={cliente}>{children}</QueryClientProvider>;
  }
  return { cliente, Envoltorio };
}

function diferido<T>() {
  let resolver: (valor: T) => void = () => {};
  let rechazar: (error: Error) => void = () => {};
  const promesa = new Promise<T>((exito, fallo) => {
    resolver = exito;
    rechazar = fallo;
  });
  return { promesa, resolver, rechazar };
}

describe("acciones optimistas de entregas", () => {
  beforeEach(() => {
    dobles.entregas = crearRepositorioEntregasFake();
    dobles.mias = crearRepositorioMisEntregasFake();
    useAvisos.setState({ actual: null });
  });

  it("la entrega directa saca el pedido al instante y lo devuelve si falla", async () => {
    const { cliente, Envoltorio } = crearEntorno();
    const listos = [
      crearPedidoListoDePrueba(),
      crearPedidoListoDePrueba({ id: "pedido-2", codigo: "AM-0002" }),
    ];
    cliente.setQueryData(clavesAsignar.listos, listos);
    const respuesta = diferido<EntregaResuelta>();
    dobles.entregas!.entregaDirecta = () => respuesta.promesa;
    const { result } = renderHook(() => useAccionesAsignar(), { wrapper: Envoltorio });

    act(() => result.current.entregaDirecta.mutate("pedido-1"));
    await waitFor(() => expect(cliente.getQueryData(clavesAsignar.listos)).toEqual([listos[1]]));

    respuesta.rechazar(new Error("conflicto"));
    await waitFor(() => expect(cliente.getQueryData(clavesAsignar.listos)).toEqual(listos));
    expect(useAvisos.getState().actual?.texto).toBe(textosEntregas.asignar.avisos.error);
  });

  it("asignar quita el pedido, avisa al terminar y la mutación empieza por pedidos", async () => {
    const { cliente, Envoltorio } = crearEntorno();
    cliente.setQueryData(clavesAsignar.listos, [crearPedidoListoDePrueba()]);
    const { result } = renderHook(() => useAccionesAsignar(), { wrapper: Envoltorio });

    act(() =>
      result.current.asignar.mutate({
        pedidoId: "pedido-1",
        repartidorId: "usuario-repartidor-1",
        repartidor: "Pedro Silva",
      }),
    );
    await waitFor(() => expect(result.current.asignar.isSuccess).toBe(true));
    expect(cliente.getMutationCache().getAll()[0]?.options.mutationKey?.[0]).toBe("pedidos");
    expect(useAvisos.getState().actual?.texto).toBe(
      textosEntregas.asignar.avisos.asignado("AM-0001", "Pedro Silva"),
    );
    expect(dobles.entregas!.llamadas).toContain("asignar:pedido-1:usuario-repartidor-1");
  });

  it("marcar entregado actualiza la página al instante y revierte si falla", async () => {
    const { cliente, Envoltorio } = crearEntorno();
    const inicial: MisEntregas = crearMisEntregasDePrueba();
    cliente.setQueryData(claveMisEntregasPagina(1), inicial);
    const respuesta = diferido<EntregaResuelta>();
    dobles.mias!.marcarEntregado = () => respuesta.promesa;
    const { result } = renderHook(() => useMarcarEntregado(), { wrapper: Envoltorio });

    act(() => result.current.mutate("pedido-1"));
    await waitFor(() =>
      expect(cliente.getQueryData<MisEntregas>(claveMisEntregasPagina(1))).toMatchObject({
        porEntregar: 0,
        entregadosHoy: 1,
        entregas: { items: [], total: 0 },
      }),
    );

    respuesta.rechazar(new Error("sin conexión"));
    await waitFor(() => expect(cliente.getQueryData(claveMisEntregasPagina(1))).toEqual(inicial));
    expect(useAvisos.getState().actual?.texto).toBe(textosEntregas.misEntregas.avisos.error);
  });
});
