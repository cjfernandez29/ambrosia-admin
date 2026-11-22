import { beforeEach, describe, expect, it } from "vitest";
import { reiniciarServidorMock, servidorMock } from "@/mock-server";
import {
  ErrorAplicacion,
  ErrorConflicto,
  ErrorNoEncontrado,
  ErrorSinPermiso,
} from "@/shared/infraestructura/errors";
import { crearRepositorioPlatos } from "../../infraestructura/fabrica-repositorio-platos";
import {
  aPaginaPlatos,
  aPlatoCatalogo,
  aPreviaPlato,
} from "../../infraestructura/mappers/mapeador-plato";
import { crearRepositorioPlatosMock } from "../../infraestructura/mocks/repositorio-platos-mock";
import { DATOS_PLATO_VALIDOS } from "../fakes/repositorio-platos-fake";

function ingresarComo(correo: string) {
  servidorMock.sesion.iniciar({ correo, contrasena: "12345" });
}

describe("repositorio de platos (mock)", () => {
  beforeEach(() => {
    localStorage.clear();
    reiniciarServidorMock();
    ingresarComo("administrador@ambrosia.com");
  });

  it("lista, obtiene, crea y edita", async () => {
    const repositorio = crearRepositorioPlatosMock(0);
    const pagina = await repositorio.listar({ pagina: 1, tamano: 5, categoria: "carbohidrato" });
    expect(pagina.total).toBe(3);
    const creado = await repositorio.crear(DATOS_PLATO_VALIDOS);
    expect(creado.codigo).toBe("PLA014");
    expect((await repositorio.obtener(creado.id)).nombre).toBe("Ají de gallina");
    const editado = await repositorio.editar(creado.id, {
      ...DATOS_PLATO_VALIDOS,
      nombre: "Ají de gallina light",
    });
    expect(editado.nombre).toBe("Ají de gallina light");
  });

  it("previsualiza la porción para el cliente", async () => {
    const previa = await crearRepositorioPlatosMock(0).previsualizar({
      kcalCliente: 432,
      kcalBebida: 0,
      componentes: DATOS_PLATO_VALIDOS.componentes,
    });
    expect(previa.porcion.componentes[0]?.gramos).toBe(240);
  });

  it("traduce 404, 409 y 403 a errores de dominio", async () => {
    const repositorio = crearRepositorioPlatosMock(0);
    await expect(repositorio.obtener("no-existe")).rejects.toBeInstanceOf(ErrorNoEncontrado);
    await repositorio.crear(DATOS_PLATO_VALIDOS);
    await expect(repositorio.crear(DATOS_PLATO_VALIDOS)).rejects.toBeInstanceOf(ErrorConflicto);
    ingresarComo("cocinero@ambrosia.com");
    await expect(repositorio.listar({ pagina: 1 })).rejects.toBeInstanceOf(ErrorSinPermiso);
  });

  it("la fábrica entrega el adaptador mock", async () => {
    expect((await crearRepositorioPlatos().listar({ pagina: 1 })).total).toBe(13);
  });
});

describe("mapeadores de platos", () => {
  it.each([aPlatoCatalogo, aPaginaPlatos, aPreviaPlato])("rechazan datos inválidos", (mapeador) => {
    expect(() => mapeador({ basura: true })).toThrow(ErrorAplicacion);
  });
});
