import { beforeEach, describe, expect, it } from "vitest";
import { reiniciarServidorMock, servidorMock } from "@/mock-server";
import {
  ErrorAplicacion,
  ErrorConflicto,
  ErrorNoEncontrado,
  ErrorSinPermiso,
  ErrorValidacion,
} from "@/shared/infraestructura/errors";
import { crearRepositorioUsuarios } from "../../infraestructura/fabrica-repositorio-usuarios";
import { aPaginaUsuarios, aUsuarioEquipo } from "../../infraestructura/mappers/mapeador-usuario";
import { crearRepositorioUsuariosMock } from "../../infraestructura/mocks/repositorio-usuarios-mock";

function ingresarComo(correo: string) {
  servidorMock.sesion.iniciar({ correo, contrasena: "12345" });
}

describe("repositorio de usuarios (mock)", () => {
  beforeEach(() => {
    localStorage.clear();
    reiniciarServidorMock();
    ingresarComo("administrador@ambrosia.com");
  });

  it("lista, crea, edita y cambia el estado", async () => {
    const repositorio = crearRepositorioUsuariosMock(0);
    expect((await repositorio.listar({ pagina: 1 })).total).toBe(5);
    const creado = await repositorio.crear({
      nombre: "Marta Quispe",
      correo: "marta@ambrosia.com",
      contrasena: "contrasena-segura-1",
      rol: "cocinero",
    });
    expect((await repositorio.editar(creado.id, { rol: "repartidor" })).rol).toBe("repartidor");
    expect((await repositorio.cambiarEstado(creado.id, false)).activo).toBe(false);
  });

  it("traduce 409, 404, 422 y 403", async () => {
    const repositorio = crearRepositorioUsuariosMock(0);
    await expect(
      repositorio.crear({
        nombre: "Otra Persona",
        correo: "cocinero@ambrosia.com",
        contrasena: "contrasena-segura-1",
        rol: "cocinero",
      }),
    ).rejects.toBeInstanceOf(ErrorConflicto);
    await expect(repositorio.editar("no-existe", { nombre: "Ana Pérez" })).rejects.toBeInstanceOf(
      ErrorNoEncontrado,
    );
    await expect(repositorio.cambiarEstado("usuario-administrador", false)).rejects.toBeInstanceOf(
      ErrorValidacion,
    );
    ingresarComo("cocinero@ambrosia.com");
    await expect(repositorio.listar({ pagina: 1 })).rejects.toBeInstanceOf(ErrorSinPermiso);
  });

  it("la fábrica entrega el adaptador mock", async () => {
    expect((await crearRepositorioUsuarios().listar({ pagina: 1 })).total).toBe(5);
  });

  it("los mapeadores rechazan datos inválidos", () => {
    expect(() => aUsuarioEquipo({ basura: true })).toThrow(ErrorAplicacion);
    expect(() => aPaginaUsuarios({ basura: true })).toThrow(ErrorAplicacion);
  });
});
