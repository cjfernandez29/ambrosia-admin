import { beforeEach, describe, expect, it } from "vitest";
import {
  esErrorApi,
  esquemaPlatoCatalogoDto,
  esquemaPreviaPlatoDto,
  type GuardarPlatoDto,
} from "@/api";
import { reiniciarServidorMock, servidorMock } from "@/mock-server";
import {
  calcularComponente,
  calcularPorcionEnGramos,
  calcularTotales,
  siguienteCodigoPlato,
} from "@/mock-server/calculos/plato";

const platos = servidorMock.platos;

function error(fn: () => unknown) {
  try {
    fn();
  } catch (e) {
    if (esErrorApi(e)) return { estado: e.estado, codigo: e.codigo, campos: e.campos };
    throw e;
  }
  throw new Error("no lanzó");
}

function ingresarComo(correo: string) {
  servidorMock.sesion.iniciar({ correo, contrasena: "12345" });
}

const NUEVO: GuardarPlatoDto = {
  nombre: "Ají de gallina",
  categoria: "plato",
  precioCentimos: 1890,
  ingredientes: ["Gallina"],
  alergenos: ["Lácteos"],
  componentes: [
    {
      nombre: "Gallina",
      gramos: 120,
      kcalPor100g: 180,
      proteinaPor100g: 25,
      carbohidratosPor100g: 0,
      grasaPor100g: 8,
    },
  ],
  intercambios: [{ de: "Gallina", a: "Pavo" }],
};

describe("cálculos de platos", () => {
  it("calcula kcal y macros por componente y los totales", () => {
    const componente = calcularComponente(NUEVO.componentes[0]!);
    expect(componente).toMatchObject({ kcal: 216, proteinaG: 30, carbohidratosG: 0, grasaG: 10 });
    expect(calcularTotales([componente, componente]).kcal).toBe(432);
  });

  it("escala los gramos para llegar a las kcal del cliente menos la bebida", () => {
    const componentes = [calcularComponente(NUEVO.componentes[0]!)];
    const porcion = calcularPorcionEnGramos(componentes, 432, 0);
    expect(porcion.componentes[0]?.gramos).toBe(240);
    expect(calcularPorcionEnGramos(componentes, 432, 216).componentes[0]?.gramos).toBe(120);
    expect(calcularPorcionEnGramos(componentes, 100, 500).componentes[0]?.gramos).toBe(0);
  });

  it("no divide entre cero si el plato no tiene kcal", () => {
    const sinKcal = [calcularComponente({ ...NUEVO.componentes[0]!, kcalPor100g: 0 })];
    expect(calcularPorcionEnGramos(sinKcal, 600, 0).componentes[0]?.gramos).toBe(120);
  });

  it("genera el siguiente código correlativo", () => {
    expect(siguienteCodigoPlato(["PLA001", "PLA013"])).toBe("PLA014");
    expect(siguienteCodigoPlato([])).toBe("PLA001");
  });
});

describe("handlerPlatos", () => {
  beforeEach(() => {
    localStorage.clear();
    reiniciarServidorMock();
  });

  it("sin sesión responde 401", () => {
    expect(error(() => platos.listar({}))).toMatchObject({ estado: 401 });
    expect(error(() => platos.obtener("plato-arroz-blanco"))).toMatchObject({ estado: 401 });
    expect(error(() => platos.crear(NUEVO))).toMatchObject({ estado: 401 });
    expect(error(() => platos.editar("plato-arroz-blanco", NUEVO))).toMatchObject({ estado: 401 });
    expect(error(() => platos.previsualizar({}))).toMatchObject({ estado: 401 });
  });

  it.each(["cocinero@ambrosia.com", "repartidor1@ambrosia.com"])("%s recibe 403", (correo) => {
    ingresarComo(correo);
    expect(error(() => platos.listar({}))).toMatchObject({ estado: 403, codigo: "SIN_PERMISO" });
    expect(error(() => platos.crear(NUEVO))).toMatchObject({ estado: 403 });
  });

  describe("como administrador", () => {
    beforeEach(() => ingresarComo("administrador@ambrosia.com"));

    it("lista el catálogo paginado y ordenado por código", () => {
      const pagina = platos.listar({ pagina: 1, tamano: 5 });
      expect(pagina).toMatchObject({ total: 13, pagina: 1, tamano: 5 });
      expect(pagina.items.map(({ codigo }) => codigo)).toEqual([
        "PLA001",
        "PLA002",
        "PLA003",
        "PLA004",
        "PLA005",
      ]);
      expect(pagina.items.every((plato) => esquemaPlatoCatalogoDto.safeParse(plato).success)).toBe(
        true,
      );
      expect(platos.listar({ pagina: 3, tamano: 5 }).items).toHaveLength(3);
    });

    it("filtra por categoría y busca sin tildes ni mayúsculas", () => {
      expect(platos.listar({ categoria: "bebida" }).total).toBe(3);
      expect(platos.listar({ q: "CESAR" }).items.map(({ nombre }) => nombre)).toEqual([
        "César de pollo",
      ]);
      expect(platos.listar({ q: "pla002" }).total).toBe(1);
      expect(platos.listar({ q: "zzz" }).total).toBe(0);
    });

    it("rechaza consultas inválidas con 422", () => {
      expect(error(() => platos.listar({ pagina: 0 }))).toMatchObject({ estado: 422 });
      expect(error(() => platos.listar({ categoria: "x" }))).toMatchObject({ estado: 422 });
      expect(error(() => platos.listar({ tamano: 51 }))).toMatchObject({ estado: 422 });
    });

    it("obtiene un plato y responde 404 si no existe o el id es inválido", () => {
      expect(platos.obtener("plato-arroz-blanco").codigo).toBe("PLA006");
      expect(error(() => platos.obtener("no-existe"))).toMatchObject({ estado: 404 });
      expect(error(() => platos.obtener("../x"))).toMatchObject({ estado: 422 });
    });

    it("crea un plato con el siguiente código y totales calculados", () => {
      const creado = platos.crear(NUEVO);
      expect(creado.codigo).toBe("PLA014");
      expect(creado.totales.kcal).toBe(216);
      expect(creado.cantidadBase).toBe(120);
      expect(creado.unidad).toBe("g");
      expect(platos.obtener(creado.id)).toEqual(creado);
      expect(platos.listar({}).total).toBe(14);
    });

    it("las bebidas usan mililitros", () => {
      const bebida = platos.crear({ ...NUEVO, nombre: "Jugo", categoria: "bebida" });
      expect(bebida.unidad).toBe("ml");
    });

    it("rechaza un nombre repetido en la misma categoría con 409, pero no en otra", () => {
      platos.crear(NUEVO);
      expect(error(() => platos.crear({ ...NUEVO, nombre: "AJI DE GALLINA" }))).toMatchObject({
        estado: 409,
        codigo: "CONFLICTO",
        campos: { nombre: expect.any(String) },
      });
      expect(platos.crear({ ...NUEVO, categoria: "ensalada" }).categoria).toBe("ensalada");
    });

    it("valida la entrada con 422", () => {
      expect(error(() => platos.crear({ ...NUEVO, componentes: [] }))).toMatchObject({
        estado: 422,
      });
      expect(
        error(() => platos.crear({ ...NUEVO, intercambios: [{ de: "Otro", a: "Pavo" }] })),
      ).toMatchObject({ estado: 422 });
    });

    it("edita un plato conservando id y código y recalcula los totales", () => {
      const original = platos.obtener("plato-seco-de-pollo");
      const editado = platos.editar(original.id, {
        ...NUEVO,
        nombre: "Seco de pollo especial",
      });
      expect(editado).toMatchObject({ id: original.id, codigo: "PLA001" });
      expect(editado.totales.kcal).toBe(216);
      expect(error(() => platos.editar("no-existe", NUEVO))).toMatchObject({ estado: 404 });
      expect(
        error(() =>
          platos.editar("plato-lomo-saltado", { ...NUEVO, nombre: "Seco de pollo especial" }),
        ),
      ).toMatchObject({ estado: 409 });
      expect(platos.editar(original.id, { ...NUEVO, nombre: "Seco de pollo especial" }).id).toBe(
        original.id,
      );
    });

    it("previsualiza componentes, totales y porción sin guardar", () => {
      const previa = platos.previsualizar({
        kcalCliente: 432,
        kcalBebida: 0,
        componentes: NUEVO.componentes,
      });
      expect(esquemaPreviaPlatoDto.safeParse(previa).success).toBe(true);
      expect(previa.totales.kcal).toBe(216);
      expect(previa.porcion.componentes[0]?.gramos).toBe(240);
      expect(platos.listar({}).total).toBe(13);
      expect(
        error(() => platos.previsualizar({ kcalCliente: 50, componentes: NUEVO.componentes })),
      ).toMatchObject({ estado: 422 });
    });
  });
});
