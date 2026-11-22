import { describe, expect, it } from "vitest";
import { ErrorValidacion } from "@/shared/infraestructura/errors";
import { listarClientes } from "../../aplicacion/listar-clientes";
import { listarComentariosCliente } from "../../aplicacion/listar-comentarios-cliente";
import { listarHistorialCliente } from "../../aplicacion/listar-historial-cliente";
import { obtenerCliente } from "../../aplicacion/obtener-cliente";
import { tieneMasPaginas } from "../../dominio/cliente";
import { crearRepositorioClientesFake } from "../fakes/repositorio-clientes-fake";

describe("casos de uso de clientes", () => {
  it("listarClientes recorta el texto de búsqueda y lo omite si queda vacío", async () => {
    const repositorio = crearRepositorioClientesFake();
    await listarClientes(repositorio, { q: "  ana  ", pagina: 2 });
    await listarClientes(repositorio, { q: "   ", pagina: 1 });
    expect(repositorio.llamadas).toEqual(["listar:ana:2", "listar::1"]);
  });

  it("obtenerCliente valida el id", async () => {
    const repositorio = crearRepositorioClientesFake();
    expect((await obtenerCliente(repositorio, "cliente-1")).id).toBe("cliente-1");
    await expect(obtenerCliente(repositorio, "../hack")).rejects.toBeInstanceOf(ErrorValidacion);
    expect(repositorio.llamadas).toEqual(["obtener:cliente-1"]);
  });

  it("historial y comentarios validan id y página", async () => {
    const repositorio = crearRepositorioClientesFake();
    await listarHistorialCliente(repositorio, "cliente-1", 2);
    await listarComentariosCliente(repositorio, "cliente-1", 1);
    await expect(listarHistorialCliente(repositorio, "cliente-1", 0)).rejects.toBeInstanceOf(
      ErrorValidacion,
    );
    await expect(listarComentariosCliente(repositorio, "X X", 1)).rejects.toBeInstanceOf(
      ErrorValidacion,
    );
    expect(repositorio.llamadas).toEqual(["historial:cliente-1:2", "comentarios:cliente-1:1"]);
  });

  it("tieneMasPaginas indica si falta cargar páginas", () => {
    expect(tieneMasPaginas({ pagina: 1, tamano: 5, total: 7 })).toBe(true);
    expect(tieneMasPaginas({ pagina: 2, tamano: 5, total: 7 })).toBe(false);
    expect(tieneMasPaginas({ pagina: 1, tamano: 5, total: 5 })).toBe(false);
  });
});
