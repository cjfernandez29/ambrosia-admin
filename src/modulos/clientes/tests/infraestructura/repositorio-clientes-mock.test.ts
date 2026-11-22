import { beforeEach, describe, expect, it } from "vitest";
import { reiniciarServidorMock, servidorMock } from "@/mock-server";
import {
  ErrorAplicacion,
  ErrorNoEncontrado,
  ErrorSinPermiso,
} from "@/shared/infraestructura/errors";
import { crearRepositorioClientes } from "../../infraestructura/fabrica-repositorio-clientes";
import {
  aClienteFicha,
  aPaginaClientes,
  aPaginaComentarios,
  aPaginaHistorial,
} from "../../infraestructura/mappers/mapeador-cliente";
import { crearRepositorioClientesMock } from "../../infraestructura/mocks/repositorio-clientes-mock";

function ingresarComo(correo: string) {
  servidorMock.sesion.iniciar({ correo, contrasena: "12345" });
}

describe("repositorio de clientes (mock)", () => {
  beforeEach(() => {
    localStorage.clear();
    reiniciarServidorMock();
    ingresarComo("administrador@ambrosia.com");
  });

  it("lista, busca y obtiene la ficha", async () => {
    const repositorio = crearRepositorioClientesMock(0);
    const pagina = await repositorio.listar({ pagina: 1 });
    expect(pagina).toMatchObject({ total: 12, tamano: 10 });
    expect((await repositorio.listar({ pagina: 1, q: "rosa" })).items[0]?.nombre).toBe("Rosa Díaz");
    expect((await repositorio.obtener("cliente-rosa-diaz")).alergias).toEqual([
      "Mariscos",
      "Lácteos",
    ]);
  });

  it("pagina el historial y los comentarios de a 5", async () => {
    const repositorio = crearRepositorioClientesMock(0);
    const historial = await repositorio.historial("cliente-carlos-ramirez", 1);
    expect(historial).toMatchObject({ total: 7, tamano: 5 });
    expect(historial.items).toHaveLength(5);
    expect((await repositorio.comentarios("cliente-carlos-ramirez", 2)).items).toHaveLength(1);
  });

  it("traduce 404 y 403 a errores de dominio", async () => {
    const repositorio = crearRepositorioClientesMock(0);
    await expect(repositorio.obtener("no-existe")).rejects.toBeInstanceOf(ErrorNoEncontrado);
    ingresarComo("cocinero@ambrosia.com");
    await expect(repositorio.listar({ pagina: 1 })).rejects.toBeInstanceOf(ErrorSinPermiso);
  });

  it("la fábrica entrega el adaptador mock", async () => {
    expect((await crearRepositorioClientes().listar({ pagina: 1 })).total).toBe(12);
  });
});

describe("mapeadores de clientes", () => {
  it.each([aPaginaClientes, aClienteFicha, aPaginaHistorial, aPaginaComentarios])(
    "rechazan datos inválidos",
    (mapeador) => {
      expect(() => mapeador({ basura: true })).toThrow(ErrorAplicacion);
    },
  );
});
