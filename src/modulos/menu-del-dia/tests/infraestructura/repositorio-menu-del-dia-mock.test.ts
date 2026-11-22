import { beforeEach, describe, expect, it } from "vitest";
import { reiniciarServidorMock, servidorMock } from "@/mock-server";
import { ErrorAplicacion, ErrorConflicto, ErrorSinPermiso } from "@/shared/infraestructura/errors";
import { crearRepositorioMenuDelDia } from "../../infraestructura/fabrica-repositorio-menu-del-dia";
import { aMenuDelDia } from "../../infraestructura/mappers/mapeador-menu-del-dia";
import { crearRepositorioMenuDelDiaMock } from "../../infraestructura/mocks/repositorio-menu-del-dia-mock";

function ingresarComo(correo: string) {
  servidorMock.sesion.iniciar({ correo, contrasena: "12345" });
}

describe("repositorio del menú del día (mock)", () => {
  beforeEach(() => {
    localStorage.clear();
    reiniciarServidorMock();
    ingresarComo("administrador@ambrosia.com");
  });

  it("obtiene, agrega, desactiva y quita", async () => {
    const repositorio = crearRepositorioMenuDelDiaMock(0);
    const inicial = await repositorio.obtener();
    expect(inicial.secciones[3]?.platos).toHaveLength(3);
    const conCrema = await repositorio.agregarPlato("almuerzos", "plato-crema-de-zapallo");
    expect(conCrema.secciones[0]?.platos).toHaveLength(5);
    const apagado = await repositorio.cambiarDisponibilidad(
      "almuerzos",
      "plato-crema-de-zapallo",
      false,
    );
    expect(apagado.secciones[0]?.platos.at(-1)?.activo).toBe(false);
    const sin = await repositorio.quitarPlato("almuerzos", "plato-crema-de-zapallo");
    expect(sin.secciones[0]?.platos).toHaveLength(4);
  });

  it("traduce los errores del servidor", async () => {
    const repositorio = crearRepositorioMenuDelDiaMock(0);
    await expect(
      repositorio.agregarPlato("almuerzos", "plato-seco-de-pollo"),
    ).rejects.toBeInstanceOf(ErrorConflicto);
    ingresarComo("repartidor1@ambrosia.com");
    await expect(repositorio.obtener()).rejects.toBeInstanceOf(ErrorSinPermiso);
  });

  it("la fábrica entrega el adaptador mock", async () => {
    expect((await crearRepositorioMenuDelDia().obtener()).secciones).toHaveLength(4);
  });

  it("el mapeador rechaza menús inválidos", () => {
    expect(() => aMenuDelDia({ dia: "x" })).toThrow(ErrorAplicacion);
  });
});
