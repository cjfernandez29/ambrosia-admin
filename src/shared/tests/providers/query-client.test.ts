import { afterEach, describe, expect, it, vi } from "vitest";
import { escucharNoAutenticado } from "@/shared/infraestructura/auth-events";
import { ErrorAplicacion, ErrorNoAutenticado } from "@/shared/infraestructura/errors";
import { crearClienteConsultas } from "@/shared/providers/query-client";

describe("crearClienteConsultas", () => {
  const quitar: Array<() => void> = [];
  afterEach(() => quitar.splice(0).forEach((fn) => fn()));

  it("avisa cuando una consulta falla por falta de sesión y no reintenta", async () => {
    const oyente = vi.fn();
    quitar.push(escucharNoAutenticado(oyente));
    const cliente = crearClienteConsultas();
    const consulta = vi.fn().mockRejectedValue(new ErrorNoAutenticado("sin sesión"));
    await expect(cliente.fetchQuery({ queryKey: ["x"], queryFn: consulta })).rejects.toThrow();
    expect(consulta).toHaveBeenCalledTimes(1);
    expect(oyente).toHaveBeenCalledTimes(1);
  });

  it("avisa cuando una mutación falla por falta de sesión", async () => {
    const oyente = vi.fn();
    quitar.push(escucharNoAutenticado(oyente));
    const cliente = crearClienteConsultas();
    const mutacion = cliente.getMutationCache().build(cliente, {
      mutationFn: () => Promise.reject(new ErrorNoAutenticado("sin sesión")),
    });
    await expect(mutacion.execute(undefined)).rejects.toThrow();
    expect(oyente).toHaveBeenCalledTimes(1);
  });

  it("no avisa con otros errores", async () => {
    const oyente = vi.fn();
    quitar.push(escucharNoAutenticado(oyente));
    const cliente = crearClienteConsultas();
    cliente.setDefaultOptions({ queries: { retry: false } });
    await expect(
      cliente.fetchQuery({
        queryKey: ["y"],
        queryFn: () => Promise.reject(new ErrorAplicacion("X", "otro")),
      }),
    ).rejects.toThrow();
    expect(oyente).not.toHaveBeenCalled();
  });
});
