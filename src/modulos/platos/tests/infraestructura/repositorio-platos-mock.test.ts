import { beforeEach, describe, expect, it } from "vitest";
import { reiniciarServidorMock, servidorMock } from "@/mock-server";
import {
  ErrorAplicacion,
  ErrorConflicto,
  ErrorNoEncontrado,
  ErrorSinPermiso,
} from "@/shared/infraestructura/errors";
import { crearRepositorioCategoriasPlato } from "../../infraestructura/fabrica-repositorio-categorias-plato";
import { crearRepositorioPlatos } from "../../infraestructura/fabrica-repositorio-platos";
import {
  aCategoriaPlato,
  aCategoriasPlato,
  aPaginaPlatos,
  aPlatoCatalogo,
  aSiguienteCodigo,
} from "../../infraestructura/mappers/mapeador-plato";
import { crearRepositorioCategoriasPlatoMock } from "../../infraestructura/mocks/repositorio-categorias-plato-mock";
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

  it("lista, obtiene, crea y edita por 100 g", async () => {
    const repositorio = crearRepositorioPlatosMock(0);
    const pagina = await repositorio.listar({ pagina: 1, tamano: 5, categoria: "carbohidrato" });
    expect(pagina.total).toBe(3);
    expect(await repositorio.siguienteCodigo()).toBe("PLA014");
    const creado = await repositorio.crear(DATOS_PLATO_VALIDOS);
    expect(creado.codigo).toBe("PLA014");
    expect(creado.cantidadBase).toBe(100);
    expect(creado.totales.kcal).toBe(137);
    expect((await repositorio.obtener(creado.id)).nombre).toBe("Ají de gallina");
    const editado = await repositorio.editar(creado.id, {
      ...DATOS_PLATO_VALIDOS,
      nombre: "Ají de gallina light",
    });
    expect(editado.nombre).toBe("Ají de gallina light");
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

describe("repositorio de categorías (mock)", () => {
  beforeEach(() => {
    localStorage.clear();
    reiniciarServidorMock();
    ingresarComo("administrador@ambrosia.com");
  });

  it("lista las cuatro base y crea una nueva", async () => {
    const repositorio = crearRepositorioCategoriasPlatoMock(0);
    expect((await repositorio.listar()).map(({ nombre }) => nombre)).toEqual([
      "Menú",
      "Carbohidratos",
      "Ensaladas",
      "Bebidas",
    ]);
    const creada = await repositorio.crear({ nombre: "Desayunos", unidad: "g" });
    expect(creada).toEqual({ id: "desayunos", nombre: "Desayunos", unidad: "g", base: false });
    await expect(repositorio.crear({ nombre: "desayunos", unidad: "ml" })).rejects.toBeInstanceOf(
      ErrorConflicto,
    );
  });

  it("la fábrica entrega el adaptador mock", async () => {
    expect(await crearRepositorioCategoriasPlato().listar()).toHaveLength(4);
  });
});

describe("mapeadores de platos", () => {
  it.each([aPlatoCatalogo, aPaginaPlatos, aSiguienteCodigo, aCategoriaPlato, aCategoriasPlato])(
    "rechazan datos inválidos",
    (mapeador) => {
      expect(() => mapeador({ basura: true })).toThrow(ErrorAplicacion);
    },
  );
});
