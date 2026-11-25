import { beforeEach, describe, expect, it } from "vitest";
import { esErrorApi, esquemaMenuDelDiaAdminDto } from "@/api";
import { reiniciarServidorMock, servidorMock } from "@/mock-server";
import { fijarAhora } from "@/mock-server/utils";

const menu = servidorMock.menuDelDia;

function error(fn: () => unknown) {
  try {
    fn();
  } catch (e) {
    if (esErrorApi(e)) return { estado: e.estado, codigo: e.codigo };
    throw e;
  }
  throw new Error("no lanzó");
}

function ingresarComo(correo: string) {
  servidorMock.sesion.iniciar({ correo, contrasena: "12345" });
}

function seccion(respuesta: ReturnType<typeof menu.obtener>, id: string) {
  return respuesta.secciones.find((candidata) => candidata.id === id)!;
}

describe("handlerMenuDelDia", () => {
  beforeEach(() => {
    localStorage.clear();
    fijarAhora(new Date("2026-11-21T15:00:00.000Z"));
    reiniciarServidorMock();
  });

  it("sin sesión responde 401 y los demás roles 403", () => {
    expect(error(() => menu.obtener({}))).toMatchObject({ estado: 401 });
    ingresarComo("cocinero@ambrosia.com");
    expect(error(() => menu.obtener({}))).toMatchObject({ estado: 403, codigo: "SIN_PERMISO" });
    expect(error(() => menu.agregarPlato("bebida", { platoId: "plato-maracuya" }))).toMatchObject({
      estado: 403,
    });
    expect(error(() => menu.quitarPlato("bebida", "plato-maracuya"))).toMatchObject({
      estado: 403,
    });
    expect(
      error(() => menu.cambiarDisponibilidad("bebida", "plato-maracuya", { activo: false })),
    ).toMatchObject({ estado: 403 });
  });

  describe("como administrador", () => {
    beforeEach(() => ingresarComo("administrador@ambrosia.com"));

    it("devuelve el menú de hoy con una sección por categoría", () => {
      const respuesta = menu.obtener({});
      expect(esquemaMenuDelDiaAdminDto.safeParse(respuesta).success).toBe(true);
      expect(respuesta.dia).toBe("2026-11-21");
      expect(respuesta.secciones.map(({ id }) => id)).toEqual([
        "plato",
        "carbohidrato",
        "ensalada",
        "bebida",
      ]);
      expect(seccion(respuesta, "plato").platos).toHaveLength(4);
      expect(seccion(respuesta, "plato").platos[2]).toMatchObject({ activo: false });
    });

    it("un día sin menú devuelve las secciones vacías", () => {
      const respuesta = menu.obtener({ dia: "2026-11-22" });
      expect(respuesta.secciones.every(({ platos }) => platos.length === 0)).toBe(true);
      expect(error(() => menu.obtener({ dia: "ayer" }))).toMatchObject({ estado: 422 });
    });

    it("agrega un plato de la categoría de la sección, activo", () => {
      const respuesta = menu.agregarPlato("plato", { platoId: "plato-crema-de-zapallo" });
      const agregado = seccion(respuesta, "plato").platos.at(-1)!;
      expect(agregado).toMatchObject({ platoId: "plato-crema-de-zapallo", activo: true });
      expect(agregado.kcal).toBe(45);
    });

    it("rechaza un plato de otra categoría (422), duplicado (409) o inexistente (404)", () => {
      expect(
        error(() => menu.agregarPlato("bebida", { platoId: "plato-crema-de-zapallo" })),
      ).toMatchObject({ estado: 422, codigo: "REGLA_NEGOCIO" });
      expect(
        error(() => menu.agregarPlato("plato", { platoId: "plato-seco-de-pollo" })),
      ).toMatchObject({ estado: 409, codigo: "CONFLICTO" });
      expect(error(() => menu.agregarPlato("plato", { platoId: "no-existe" }))).toMatchObject({
        estado: 404,
      });
      expect(error(() => menu.agregarPlato("no-existe", { platoId: "x" }))).toMatchObject({
        estado: 404,
      });
      expect(error(() => menu.agregarPlato("X Y", { platoId: "x" }))).toMatchObject({
        estado: 422,
      });
      expect(error(() => menu.agregarPlato("plato", {}))).toMatchObject({ estado: 422 });
    });

    it("quita un plato del menú sin borrarlo del catálogo", () => {
      const respuesta = menu.quitarPlato("bebida", "plato-limonada");
      expect(seccion(respuesta, "bebida").platos.map(({ platoId }) => platoId)).not.toContain(
        "plato-limonada",
      );
      expect(servidorMock.platos.obtener("plato-limonada").nombre).toBe("Limonada con stevia");
      expect(error(() => menu.quitarPlato("bebida", "plato-limonada"))).toMatchObject({
        estado: 404,
      });
    });

    it("activa y desactiva un plato", () => {
      const apagado = menu.cambiarDisponibilidad("bebida", "plato-maracuya", { activo: false });
      expect(seccion(apagado, "bebida").platos.at(-1)).toMatchObject({ activo: false });
      const prendido = menu.cambiarDisponibilidad("bebida", "plato-maracuya", { activo: true });
      expect(seccion(prendido, "bebida").platos.at(-1)).toMatchObject({ activo: true });
      expect(
        error(() => menu.cambiarDisponibilidad("bebida", "plato-maracuya", { activo: "si" })),
      ).toMatchObject({ estado: 422 });
      expect(
        error(() => menu.cambiarDisponibilidad("bebida", "plato-quinua", { activo: false })),
      ).toMatchObject({ estado: 404 });
    });

    it("el menú de otro día se arma aparte", () => {
      menu.agregarPlato("ensalada", { platoId: "plato-ensalada-grande", dia: "2026-11-22" });
      expect(seccion(menu.obtener({ dia: "2026-11-22" }), "ensalada").platos).toHaveLength(1);
      expect(seccion(menu.obtener({}), "ensalada").platos).toHaveLength(2);
      expect(
        seccion(menu.quitarPlato("ensalada", "plato-ensalada-grande", "2026-11-22"), "ensalada")
          .platos,
      ).toHaveLength(0);
    });

    it("una categoría nueva aparece como sección vacía y acepta sus platos", () => {
      servidorMock.categoriasPlato.crear({ nombre: "Desayunos", unidad: "g" });
      const respuesta = menu.obtener({});
      expect(esquemaMenuDelDiaAdminDto.safeParse(respuesta).success).toBe(true);
      expect(seccion(respuesta, "desayunos")).toMatchObject({
        nombre: "Desayunos",
        categoria: "desayunos",
        unidad: "g",
        platos: [],
      });
      const pan = servidorMock.platos.crear({
        nombre: "Pan con palta",
        servicio: "almuerzo",
        categoria: "desayunos",
        precioCentimos: 450,
        proteinaG: 6,
        carbohidratosG: 30,
        grasaG: 10,
      });
      const conPan = menu.agregarPlato("desayunos", { platoId: pan.id });
      expect(seccion(conPan, "desayunos").platos.map(({ nombre }) => nombre)).toEqual([
        "Pan con palta",
      ]);
      expect(error(() => menu.agregarPlato("plato", { platoId: pan.id }))).toMatchObject({
        estado: 422,
      });
    });

    it("la sección de bebidas indica 100 ml", () => {
      expect(seccion(menu.obtener({}), "bebida")).toMatchObject({ unidad: "ml" });
    });

    it("un plato editado en el catálogo se refleja en el menú", () => {
      const original = servidorMock.platos.obtener("plato-arroz-blanco");
      servidorMock.platos.editar(original.id, {
        nombre: "Arroz integral",
        servicio: "almuerzo",
        categoria: "carbohidrato",
        precioCentimos: 700,
        proteinaG: original.totales.proteinaG,
        carbohidratosG: original.totales.carbohidratosG,
        grasaG: original.totales.grasaG,
      });
      const plato = seccion(menu.obtener({}), "carbohidrato").platos[0]!;
      expect(plato).toMatchObject({ nombre: "Arroz integral", precioCentimos: 700 });
    });
  });
});
