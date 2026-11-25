import { beforeEach, describe, expect, it } from "vitest";
import { esErrorApi, esquemaPlatoCatalogoDto, type GuardarPlatoDto } from "@/api";
import { reiniciarServidorMock, servidorMock } from "@/mock-server";
import { calcularTotalesPlato, siguienteCodigoPlato } from "@/mock-server/calculos/plato";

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
  servicio: "almuerzo",
  categoria: "plato",
  precioCentimos: 790,
  proteinaG: 12.5,
  carbohidratosG: 6,
  grasaG: 7,
};

describe("cálculos de platos", () => {
  it("calcula las kcal por 100 g: 4 por proteína y carbohidrato, 9 por grasa", () => {
    expect(calcularTotalesPlato(NUEVO)).toEqual({
      kcal: 137,
      proteinaG: 12.5,
      carbohidratosG: 6,
      grasaG: 7,
      proteinaKcal: 50,
      carbohidratosKcal: 24,
      grasaKcal: 63,
    });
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
    expect(error(() => platos.siguienteCodigo())).toMatchObject({ estado: 401 });
    expect(error(() => platos.crear(NUEVO))).toMatchObject({ estado: 401 });
    expect(error(() => platos.editar("plato-arroz-blanco", NUEVO))).toMatchObject({ estado: 401 });
  });

  it.each(["cocinero@ambrosia.com", "repartidor1@ambrosia.com"])("%s recibe 403", (correo) => {
    ingresarComo(correo);
    expect(error(() => platos.listar({}))).toMatchObject({ estado: 403, codigo: "SIN_PERMISO" });
    expect(error(() => platos.crear(NUEVO))).toMatchObject({ estado: 403 });
  });

  describe("como administrador", () => {
    beforeEach(() => ingresarComo("administrador@ambrosia.com"));

    it("lista el catálogo paginado, ordenado por código y por 100 g o 100 ml", () => {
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
      expect(platos.listar({ tamano: 50 }).items.every((p) => p.cantidadBase === 100)).toBe(true);
      expect(platos.listar({ pagina: 3, tamano: 5 }).items).toHaveLength(3);
    });

    it("el catálogo solo trae las cuatro categorías base", () => {
      const categorias = new Set(platos.listar({ tamano: 50 }).items.map((p) => p.categoria));
      expect([...categorias].sort()).toEqual(["bebida", "carbohidrato", "ensalada", "plato"]);
    });

    it("filtra por categoría y busca sin tildes ni mayúsculas", () => {
      expect(platos.listar({ categoria: "bebida" }).total).toBe(3);
      expect(platos.listar({ categoria: "bebida" }).items.every((p) => p.unidad === "ml")).toBe(
        true,
      );
      expect(platos.listar({ q: "MEDIANA" }).items.map(({ nombre }) => nombre)).toEqual([
        "Ensalada mediana",
      ]);
      expect(platos.listar({ q: "pla002" }).total).toBe(1);
      expect(platos.listar({ q: "zzz" }).total).toBe(0);
    });

    it("rechaza consultas inválidas con 422", () => {
      expect(error(() => platos.listar({ pagina: 0 }))).toMatchObject({ estado: 422 });
      expect(error(() => platos.listar({ categoria: "X Y" }))).toMatchObject({ estado: 422 });
      expect(error(() => platos.listar({ tamano: 51 }))).toMatchObject({ estado: 422 });
    });

    it("obtiene un plato y responde 404 si no existe o el id es inválido", () => {
      expect(platos.obtener("plato-arroz-blanco").codigo).toBe("PLA006");
      expect(error(() => platos.obtener("no-existe"))).toMatchObject({ estado: 404 });
      expect(error(() => platos.obtener("../x"))).toMatchObject({ estado: 422 });
    });

    it("da el siguiente código antes de crear", () => {
      expect(platos.siguienteCodigo()).toEqual({ codigo: "PLA014" });
    });

    it("crea un plato por 100 g con el siguiente código y kcal calculadas", () => {
      const creado = platos.crear(NUEVO);
      expect(creado).toMatchObject({
        codigo: "PLA014",
        cantidadBase: 100,
        unidad: "g",
        servicio: "almuerzo",
        precioCentimos: 790,
      });
      expect(creado.totales.kcal).toBe(137);
      expect(platos.obtener(creado.id)).toEqual(creado);
      expect(platos.listar({}).total).toBe(14);
      expect(platos.siguienteCodigo().codigo).toBe("PLA015");
    });

    it("las bebidas usan 100 ml", () => {
      const bebida = platos.crear({ ...NUEVO, nombre: "Jugo", categoria: "bebida" });
      expect(bebida).toMatchObject({ unidad: "ml", cantidadBase: 100 });
    });

    it("una categoría nueva usa su propia unidad", () => {
      servidorMock.categoriasPlato.crear({ nombre: "Jugos especiales", unidad: "ml" });
      const jugo = platos.crear({ ...NUEVO, nombre: "Jugo verde", categoria: "jugos-especiales" });
      expect(jugo.unidad).toBe("ml");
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
      expect(error(() => platos.crear({ ...NUEVO, proteinaG: -1 }))).toMatchObject({
        estado: 422,
      });
      expect(
        error(() => platos.crear({ ...NUEVO, proteinaG: 50, carbohidratosG: 40, grasaG: 20 })),
      ).toMatchObject({ estado: 422 });
      expect(error(() => platos.crear({ ...NUEVO, proteinaG: 1.25 }))).toMatchObject({
        estado: 422,
      });
      expect(error(() => platos.crear({ ...NUEVO, categoria: "inexistente" }))).toMatchObject({
        estado: 422,
        campos: { categoria: expect.any(String) },
      });
    });

    it("edita un plato conservando id y código y recalcula los totales", () => {
      const original = platos.obtener("plato-seco-de-pollo");
      const editado = platos.editar(original.id, {
        ...NUEVO,
        nombre: "Seco de pollo especial",
      });
      expect(editado).toMatchObject({ id: original.id, codigo: "PLA001" });
      expect(editado.totales.kcal).toBe(137);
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
  });
});

describe("handlerPlatos · porción fija y eliminar", () => {
  const platos = servidorMock.platos;

  beforeEach(() => {
    localStorage.clear();
    reiniciarServidorMock();
    ingresarComo("administrador@ambrosia.com");
  });

  it("las ensaladas traen porción fija y precio por porción", () => {
    const ensaladas = platos.listar({ categoria: "ensalada" }).items;
    expect(
      ensaladas.map(({ nombre, porcionFija, precioCentimos }) => [
        nombre,
        porcionFija,
        precioCentimos,
      ]),
    ).toEqual([
      ["Ensalada mediana", 150, 300],
      ["Ensalada grande", 300, 500],
    ]);
    expect(platos.obtener("plato-seco-de-pollo").porcionFija).toBeNull();
  });

  it("guarda la porción fija al crear y rechaza valores inválidos", () => {
    const base = {
      nombre: "Ensalada familiar",
      servicio: "almuerzo" as const,
      categoria: "ensalada",
      precioCentimos: 900,
      proteinaG: 1,
      carbohidratosG: 3,
      grasaG: 0,
    };
    expect(platos.crear({ ...base, porcionFija: 600 }).porcionFija).toBe(600);
    expect(error(() => platos.crear({ ...base, nombre: "Otra", porcionFija: 0 }))).toMatchObject({
      estado: 422,
    });
  });

  it("elimina un plato que no está en el menú vigente", () => {
    platos.eliminar("plato-crema-de-zapallo");
    expect(error(() => platos.obtener("plato-crema-de-zapallo"))).toMatchObject({ estado: 404 });
  });

  it("no elimina un plato que está en el menú del día (409) ni uno inexistente (404)", () => {
    expect(error(() => platos.eliminar("plato-seco-de-pollo"))).toMatchObject({
      estado: 409,
      codigo: "CONFLICTO",
    });
    servidorMock.menuDelDia.quitarPlato("plato", "plato-seco-de-pollo");
    platos.eliminar("plato-seco-de-pollo");
    expect(error(() => platos.eliminar("plato-seco-de-pollo"))).toMatchObject({ estado: 404 });
  });

  it("otros roles reciben 403", () => {
    ingresarComo("cocinero@ambrosia.com");
    expect(error(() => platos.eliminar("plato-crema-de-zapallo"))).toMatchObject({ estado: 403 });
  });
});
