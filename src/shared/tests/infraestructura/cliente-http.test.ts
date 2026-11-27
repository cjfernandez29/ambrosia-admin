import { describe, expect, it, vi } from "vitest";
import { conErroresDeDominioAsync } from "@/shared/infraestructura/con-errores-de-dominio";
import { ErrorConflicto } from "@/shared/infraestructura/errors";
import { crearClienteHttp, ErrorRespuestaHttp } from "@/shared/infraestructura/http/cliente-http";

const URL_BASE = "https://api.ambrosia.pe";

type FetchFalso = (url: URL, opciones: RequestInit) => Promise<Response>;

function respuesta(estado: number, cuerpo?: unknown): Response {
  return new Response(cuerpo === undefined ? null : JSON.stringify(cuerpo), {
    status: estado,
    headers: { "Content-Type": "application/json" },
  });
}

function fetchQueEspera() {
  return vi.fn(
    (_url: string | URL | Request, opciones?: RequestInit) =>
      new Promise<Response>((_resolver, rechazar) => {
        opciones?.signal?.addEventListener("abort", () => rechazar(opciones.signal?.reason));
      }),
  );
}

describe("crearClienteHttp", () => {
  it("devuelve el cuerpo JSON y envía credenciales", async () => {
    const fetchFalso = vi.fn<FetchFalso>(async () => respuesta(200, { ok: true }));
    const cliente = crearClienteHttp({ urlBase: URL_BASE, fetch: fetchFalso as typeof fetch });
    expect(await cliente.solicitar({ ruta: "/admin/contadores" })).toEqual({ ok: true });
    const [url, opciones] = fetchFalso.mock.calls[0]!;
    expect(url.toString()).toBe(`${URL_BASE}/admin/contadores`);
    expect(opciones.credentials).toBe("include");
    expect(opciones.method).toBe("GET");
  });

  it("envía el cuerpo como JSON en las mutaciones y no las reintenta", async () => {
    const fetchFalso = vi.fn<FetchFalso>(async () =>
      respuesta(500, { codigo: "INTERNO", mensaje: "Falla" }),
    );
    const cliente = crearClienteHttp({
      urlBase: URL_BASE,
      fetch: fetchFalso as typeof fetch,
      reintentosGet: 2,
    });
    await expect(
      cliente.solicitar({ ruta: "/admin/pagos/p-1/confirmar", metodo: "POST", cuerpo: { a: 1 } }),
    ).rejects.toMatchObject({ estado: 500, codigo: "INTERNO" });
    expect(fetchFalso).toHaveBeenCalledTimes(1);
    expect(fetchFalso.mock.calls[0]![1].body).toBe(JSON.stringify({ a: 1 }));
  });

  it("reintenta solo los GET que fallan en el servidor", async () => {
    const fetchFalso = vi
      .fn()
      .mockResolvedValueOnce(respuesta(503, { codigo: "INTERNO", mensaje: "Ocupado" }))
      .mockResolvedValueOnce(respuesta(200, [1, 2]));
    const cliente = crearClienteHttp({ urlBase: URL_BASE, fetch: fetchFalso });
    expect(await cliente.solicitar({ ruta: "/admin/pedidos" })).toEqual([1, 2]);
    expect(fetchFalso).toHaveBeenCalledTimes(2);
  });

  it("no reintenta un 4xx y se traduce a error de dominio por su forma", async () => {
    const fetchFalso = vi.fn(async () =>
      respuesta(409, { codigo: "CONFLICTO", mensaje: "Ya resuelto" }),
    );
    const cliente = crearClienteHttp({ urlBase: URL_BASE, fetch: fetchFalso });
    const promesa = conErroresDeDominioAsync(() => cliente.solicitar({ ruta: "/admin/pagos" }));
    await expect(promesa).rejects.toBeInstanceOf(ErrorConflicto);
    expect(fetchFalso).toHaveBeenCalledTimes(1);
  });

  it("corta la petición al vencer el tiempo límite", async () => {
    const cliente = crearClienteHttp({
      urlBase: URL_BASE,
      fetch: fetchQueEspera() as typeof fetch,
      tiempoLimiteMs: 20,
      reintentosGet: 0,
    });
    await expect(cliente.solicitar({ ruta: "/admin/pedidos" })).rejects.toMatchObject({
      estado: 504,
      codigo: "TIEMPO_AGOTADO",
    });
  });

  it("respeta la cancelación de quien llama sin reintentar", async () => {
    const fetchFalso = fetchQueEspera();
    const cliente = crearClienteHttp({
      urlBase: URL_BASE,
      fetch: fetchFalso as typeof fetch,
      reintentosGet: 3,
    });
    const control = new AbortController();
    const promesa = cliente.solicitar({ ruta: "/admin/pedidos", signal: control.signal });
    control.abort();
    await expect(promesa).rejects.toMatchObject({ name: "AbortError" });
    expect(fetchFalso).toHaveBeenCalledTimes(1);
  });

  it("un error de red se informa como sin conexión", async () => {
    const fetchFalso = vi.fn(async () => {
      throw new TypeError("Failed to fetch");
    });
    const cliente = crearClienteHttp({ urlBase: URL_BASE, fetch: fetchFalso, reintentosGet: 0 });
    const error = await cliente.solicitar({ ruta: "/admin/pedidos" }).catch((fallo) => fallo);
    expect(error).toBeInstanceOf(ErrorRespuestaHttp);
    expect(error).toMatchObject({ estado: 503, codigo: "SIN_CONEXION" });
  });

  it("un cuerpo de error desconocido se informa como error interno", async () => {
    const fetchFalso = vi.fn(async () => new Response("<html>", { status: 502 }));
    const cliente = crearClienteHttp({ urlBase: URL_BASE, fetch: fetchFalso, reintentosGet: 0 });
    await expect(cliente.solicitar({ ruta: "/admin/pedidos" })).rejects.toMatchObject({
      estado: 502,
      codigo: "INTERNO",
    });
  });

  it("una respuesta 204 devuelve null", async () => {
    const fetchFalso = vi.fn(async () => new Response(null, { status: 204 }));
    const cliente = crearClienteHttp({ urlBase: URL_BASE, fetch: fetchFalso });
    expect(await cliente.solicitar({ ruta: "/admin/x", metodo: "DELETE" })).toBeNull();
  });
});
